"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { Loader2, ShieldCheck } from "lucide-react";
import { toast } from "sonner";

import { resendLoginOtp } from "@/lib/actions/two-factor";
import { AUTH_ERROR_CODES, authErrorMessage } from "@/lib/auth/error-codes";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { OtpInput } from "@/components/auth/otp-input";

const RESEND_COOLDOWN_SECONDS = 45;

export function TwoFactorStep({
  email,
  challengeToken,
  onBack,
  onVerified,
}: {
  email: string;
  challengeToken: string;
  onBack: () => void;
  onVerified: () => void;
}) {
  const router = useRouter();
  const [useRecoveryCode, setUseRecoveryCode] = React.useState(false);
  const [otp, setOtp] = React.useState("");
  const [recoveryCode, setRecoveryCode] = React.useState("");
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [isResending, setIsResending] = React.useState(false);
  const [cooldown, setCooldown] = React.useState(RESEND_COOLDOWN_SECONDS);

  React.useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => setCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  async function handleVerify(e: React.FormEvent) {
    e.preventDefault();
    setIsSubmitting(true);

    // Only include whichever of otp/recoveryCode is actually being
    // submitted. next-auth serializes this object via `URLSearchParams`,
    // which turns an `undefined` value into the literal string
    // "undefined" rather than omitting the key — if both keys were always
    // present, the server would see a truthy (but bogus) recoveryCode on
    // every plain-OTP submission and validate the wrong thing.
    const result = await signIn("credentials", {
      email,
      challengeToken,
      redirect: false,
      ...(useRecoveryCode ? { recoveryCode } : { otp }),
    });

    setIsSubmitting(false);

    if (result?.error) {
      toast.error(authErrorMessage(result.code));
      // The challenge token is dead either way — no point staying on a
      // screen that can never succeed. Send them back to start over.
      if (result.code === AUTH_ERROR_CODES.ChallengeExpired) {
        onBack();
      }
      return;
    }

    onVerified();
    router.push("/dashboard");
    router.refresh();
  }

  async function handleResend() {
    setIsResending(true);
    const result = await resendLoginOtp(challengeToken);
    setIsResending(false);

    if (!result.success) {
      toast.error(result.error);
      return;
    }

    toast.success("New code sent");
    setCooldown(RESEND_COOLDOWN_SECONDS);
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col items-center gap-2 text-center">
        <ShieldCheck className="text-muted-foreground size-8" />
        <h1 className="text-xl font-semibold">Verify your identity</h1>
        <p className="text-muted-foreground text-sm">
          {useRecoveryCode
            ? "Enter one of your recovery codes"
            : `Enter the 6-digit code we sent to ${email}`}
        </p>
      </div>

      <form onSubmit={handleVerify} className="flex flex-col gap-4">
        {useRecoveryCode ? (
          <div className="flex flex-col gap-2">
            <Label htmlFor="recovery-code">Recovery code</Label>
            <Input
              id="recovery-code"
              autoFocus
              placeholder="XXXXX-XXXXX"
              value={recoveryCode}
              onChange={(e) => setRecoveryCode(e.target.value)}
            />
          </div>
        ) : (
          <div className="flex flex-col items-center gap-2">
            <Label htmlFor="otp" className="sr-only">
              Verification code
            </Label>
            <OtpInput value={otp} onChange={setOtp} autoFocus />
          </div>
        )}

        <Button
          type="submit"
          className="w-full"
          disabled={isSubmitting || (useRecoveryCode ? !recoveryCode : otp.length !== 6)}
        >
          {isSubmitting && <Loader2 className="animate-spin" />}
          Verify
        </Button>
      </form>

      <div className="flex flex-col items-center gap-2 text-sm">
        {!useRecoveryCode && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={cooldown > 0 || isResending}
            onClick={handleResend}
          >
            {isResending && <Loader2 className="animate-spin" />}
            {cooldown > 0 ? `Resend code in ${cooldown}s` : "Resend code"}
          </Button>
        )}

        <button
          type="button"
          onClick={() => setUseRecoveryCode((v) => !v)}
          className="text-muted-foreground hover:text-foreground underline underline-offset-2"
        >
          {useRecoveryCode ? "Use a verification code instead" : "Use a recovery code instead"}
        </button>

        <button
          type="button"
          onClick={onBack}
          className="text-muted-foreground hover:text-foreground underline underline-offset-2"
        >
          Back to sign in
        </button>
      </div>
    </div>
  );
}
