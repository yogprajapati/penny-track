"use server";

import connectDB from "@/lib/db/connect";
import User from "@/lib/db/models/User";
import { verifyPassword } from "@/lib/auth/password";
import { issueOtp } from "@/lib/auth/otp-flow";
import { issueChallengeToken, resolveChallengeToken } from "@/lib/auth/challenge";
import {
  isLockedOut,
  lockoutRemainingMinutes,
  recordFailedLogin,
  resetFailedLogins,
} from "@/lib/auth/login-attempts";
import { beginLoginSchema, challengeTokenSchema } from "@/lib/validations/two-factor";
import { toActionError, type ActionResult } from "@/lib/actions/errors";

const INVALID_CREDENTIALS = "Invalid email or password";

export type BeginLoginResult =
  | { success: true; twoFactorRequired: false }
  | { success: true; twoFactorRequired: true; challengeToken: string }
  | { success: false; error: string };

/**
 * First step of login: verifies the password and, if the account has 2FA
 * enabled, issues a short-lived challenge token and sends an OTP. The
 * challenge token — not the password — is what the client holds onto for
 * the rest of the 2FA flow (see components/auth/two-factor-step.tsx), so
 * it survives a page reload and never needs the password kept around in
 * the browser. The actual session is only created once
 * `signIn("credentials", ...)` succeeds — this action never signs anyone
 * in by itself.
 */
export async function beginLogin(input: unknown): Promise<BeginLoginResult> {
  try {
    const { email, password } = beginLoginSchema.parse(input);

    await connectDB();
    const user = await User.findOne({ email }).select(
      "+password +failedLoginAttempts +lockedUntil"
    );

    if (!user || !user.password) {
      return { success: false, error: INVALID_CREDENTIALS };
    }

    if (isLockedOut(user)) {
      return {
        success: false,
        error: `Too many failed attempts. Try again in ${lockoutRemainingMinutes(user)} minute(s).`,
      };
    }

    const isValid = await verifyPassword(password, user.password);
    if (!isValid) {
      await recordFailedLogin(user._id);
      return { success: false, error: INVALID_CREDENTIALS };
    }

    await resetFailedLogins(user._id);

    if (!user.twoFactorEnabled) {
      return { success: true, twoFactorRequired: false };
    }

    const challengeToken = await issueChallengeToken(user._id);

    const issued = await issueOtp(user._id, user.email);
    if (!issued.success) {
      return { success: false, error: issued.error };
    }
    return { success: true, twoFactorRequired: true, challengeToken };
  } catch (error) {
    return { success: false, error: toActionError(error) };
  }
}

/** Resends the OTP for a pending 2FA login, identified by its challenge token. */
export async function resendLoginOtp(challengeTokenInput: unknown): Promise<ActionResult> {
  try {
    const challengeToken = challengeTokenSchema.parse(challengeTokenInput);

    await connectDB();
    const user = await resolveChallengeToken(challengeToken);

    if (!user) {
      return { success: false, error: "Your session expired. Please sign in again." };
    }

    return issueOtp(user._id, user.email);
  } catch (error) {
    return { success: false, error: toActionError(error) };
  }
}
