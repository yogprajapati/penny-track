"use client";

import * as React from "react";
import { Loader2, ShieldCheck, ShieldOff } from "lucide-react";
import { toast } from "sonner";

import {
  confirmEnableTwoFactor,
  disableTwoFactor,
  requestTwoFactorOtp,
} from "@/lib/actions/account-security";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { OtpInput } from "@/components/auth/otp-input";
import { RecoveryCodesDialog } from "@/components/settings/recovery-codes-dialog";

type Step = "idle" | "enable-otp" | "disable-otp";

export function TwoFactorSettings({ initialEnabled }: { initialEnabled: boolean }) {
  const [enabled, setEnabled] = React.useState(initialEnabled);
  const [step, setStep] = React.useState<Step>("idle");
  const [otp, setOtp] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [isLoading, setIsLoading] = React.useState(false);
  const [recoveryCodes, setRecoveryCodes] = React.useState<string[] | null>(null);

  function reset() {
    setStep("idle");
    setOtp("");
    setPassword("");
  }

  async function startEnable() {
    setIsLoading(true);
    const result = await requestTwoFactorOtp();
    setIsLoading(false);

    if (!result.success) {
      toast.error(result.error);
      return;
    }

    toast.success("Verification code sent to your email");
    setStep("enable-otp");
  }

  async function confirmEnable(e: React.FormEvent) {
    e.preventDefault();
    setIsLoading(true);
    const result = await confirmEnableTwoFactor(otp);
    setIsLoading(false);

    if (!result.success) {
      toast.error(result.error);
      return;
    }

    setEnabled(true);
    reset();
    setRecoveryCodes(result.recoveryCodes);
  }

  async function startDisable() {
    setIsLoading(true);
    const result = await requestTwoFactorOtp();
    setIsLoading(false);

    if (!result.success) {
      toast.error(result.error);
      return;
    }

    toast.success("Verification code sent to your email");
    setStep("disable-otp");
  }

  async function confirmDisable(e: React.FormEvent) {
    e.preventDefault();
    setIsLoading(true);
    const result = await disableTwoFactor({ password, otp });
    setIsLoading(false);

    if (!result.success) {
      toast.error(result.error);
      return;
    }

    toast.success("Two-factor authentication disabled");
    setEnabled(false);
    reset();
  }

  if (step === "enable-otp") {
    return (
      <form onSubmit={confirmEnable} className="flex flex-col gap-3">
        <p className="text-muted-foreground text-sm">
          Enter the code we emailed you to confirm.
        </p>
        <OtpInput value={otp} onChange={setOtp} autoFocus />
        <div className="flex gap-2">
          <Button type="button" variant="outline" onClick={reset}>
            Cancel
          </Button>
          <Button type="submit" disabled={isLoading || otp.length !== 6}>
            {isLoading && <Loader2 className="animate-spin" />}
            Confirm
          </Button>
        </div>
      </form>
    );
  }

  if (step === "disable-otp") {
    return (
      <form onSubmit={confirmDisable} className="flex flex-col gap-3">
        <p className="text-muted-foreground text-sm">
          Enter your password and the code we emailed you to disable two-factor authentication.
        </p>
        <div className="flex flex-col gap-2">
          <Label htmlFor="disable-password">Password</Label>
          <Input
            id="disable-password"
            type="password"
            autoFocus
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>
        <OtpInput value={otp} onChange={setOtp} />
        <div className="flex gap-2">
          <Button type="button" variant="outline" onClick={reset}>
            Cancel
          </Button>
          <Button
            type="submit"
            variant="destructive"
            disabled={isLoading || otp.length !== 6 || !password}
          >
            {isLoading && <Loader2 className="animate-spin" />}
            Disable
          </Button>
        </div>
      </form>
    );
  }

  return (
    <>
      <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex items-center gap-2">
          {enabled ? (
            <ShieldCheck className="text-success size-5 shrink-0" />
          ) : (
            <ShieldOff className="text-muted-foreground size-5 shrink-0" />
          )}
          <div>
            <p className="text-sm font-medium">
              {enabled ? "Two-factor authentication is on" : "Two-factor authentication is off"}
            </p>
            <p className="text-muted-foreground text-xs">
              {enabled
                ? "We'll email a code each time you sign in."
                : "Add an email verification step at sign-in."}
            </p>
          </div>
        </div>
        {enabled ? (
          <Button variant="outline" onClick={startDisable} disabled={isLoading}>
            {isLoading && <Loader2 className="animate-spin" />}
            Disable
          </Button>
        ) : (
          <Button onClick={startEnable} disabled={isLoading}>
            {isLoading && <Loader2 className="animate-spin" />}
            Enable
          </Button>
        )}
      </div>

      {recoveryCodes && (
        <RecoveryCodesDialog codes={recoveryCodes} onClose={() => setRecoveryCodes(null)} />
      )}
    </>
  );
}
