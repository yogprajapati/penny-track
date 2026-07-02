"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { signIn } from "next-auth/react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

import { loginSchema, type LoginInput } from "@/lib/validations/auth";
import { beginLogin } from "@/lib/actions/two-factor";
import { authErrorMessage } from "@/lib/auth/error-codes";
import { usePendingTwoFactor } from "@/lib/auth/two-factor-session";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Separator } from "@/components/ui/separator";
import { GoogleSignInButton } from "@/components/auth/google-signin-button";
import { TwoFactorStep } from "@/components/auth/two-factor-step";

// Keyed by the `error` query param on redirect to this page — either a
// NextAuth built-in error code, or one of our own (e.g. AccountDeleted,
// set by app/api/auth/session-invalid/route.ts). Distinct from the
// separate `code` param used for credentials failures — see
// lib/auth/error-codes.ts.
const OAUTH_ERROR_MESSAGES: Record<string, string> = {
  OAuthEmailInUse:
    "This email already has a password-based account. Please sign in with your email and password instead.",
  AccountDeleted:
    "Your account is no longer available. Please sign in again or create a new account.",
};

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [pendingTwoFactor, saveTwoFactorSession, clearTwoFactorSession] = usePendingTwoFactor();

  const form = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  React.useEffect(() => {
    const error = searchParams.get("error");
    if (error && OAUTH_ERROR_MESSAGES[error]) {
      toast.error(OAUTH_ERROR_MESSAGES[error]);
    }
    // Only run once on mount — this reflects a redirect-time error, not live state.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function onSubmit(values: LoginInput) {
    setIsSubmitting(true);

    const check = await beginLogin(values);

    if (!check.success) {
      setIsSubmitting(false);
      toast.error(check.error);
      return;
    }

    if (check.twoFactorRequired) {
      setIsSubmitting(false);
      // A page reload while on the OTP step resumes here instead of
      // bouncing back to the password form — the server still
      // independently enforces the challenge token's real expiry either way.
      saveTwoFactorSession({ email: values.email, challengeToken: check.challengeToken });
      return;
    }

    const result = await signIn("credentials", {
      email: values.email,
      password: values.password,
      redirect: false,
    });

    setIsSubmitting(false);

    if (result?.error) {
      toast.error(authErrorMessage(result.code));
      return;
    }

    router.push("/dashboard");
    router.refresh();
  }

  if (pendingTwoFactor) {
    return (
      <TwoFactorStep
        email={pendingTwoFactor.email}
        challengeToken={pendingTwoFactor.challengeToken}
        onBack={clearTwoFactorSession}
        onVerified={clearTwoFactorSession}
      />
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1 text-center">
        <h1 className="text-xl font-semibold">Welcome back</h1>
        <p className="text-muted-foreground text-sm">
          Sign in to your PennyTrack account
        </p>
      </div>

      <GoogleSignInButton />

      <div className="flex items-center gap-3">
        <Separator className="flex-1" />
        <span className="text-muted-foreground text-xs">OR</span>
        <Separator className="flex-1" />
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-4">
          <FormField
            control={form.control}
            name="email"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Email</FormLabel>
                <FormControl>
                  <Input type="email" autoComplete="email" placeholder="you@example.com" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="password"
            render={({ field }) => (
              <FormItem>
                <div className="flex items-center justify-between">
                  <FormLabel>Password</FormLabel>
                  <Link
                    href="/forgot-password"
                    className="text-muted-foreground text-xs hover:text-foreground"
                  >
                    Forgot password?
                  </Link>
                </div>
                <FormControl>
                  <Input type="password" autoComplete="current-password" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <Button type="submit" className="w-full" disabled={isSubmitting}>
            {isSubmitting && <Loader2 className="animate-spin" />}
            Sign in
          </Button>
        </form>
      </Form>

      <p className="text-muted-foreground text-center text-sm">
        Don&apos;t have an account?{" "}
        <Link href="/register" className="text-foreground font-medium hover:underline">
          Sign up
        </Link>
      </p>
    </div>
  );
}
