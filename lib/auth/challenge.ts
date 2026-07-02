import { randomBytes } from "crypto";
import type { Types } from "mongoose";

import User from "@/lib/db/models/User";
import { hashToken } from "@/lib/auth/tokens";

// Outlives a few OTP resend cycles, so a slow user (or a page reload) isn't
// forced to restart from the password step.
export const CHALLENGE_TTL_MS = 10 * 60 * 1000; // 10 minutes

/**
 * Issued right after a password check succeeds for a 2FA-enabled account.
 * The raw token goes to the client (sessionStorage, not the password) and
 * proves "password already verified" for the rest of this login attempt —
 * the OTP step re-presents this instead of the password, so it survives a
 * page reload without ever holding the password in the browser.
 */
export async function issueChallengeToken(userId: Types.ObjectId | string): Promise<string> {
  const rawToken = randomBytes(32).toString("hex");
  const expires = new Date(Date.now() + CHALLENGE_TTL_MS);

  await User.findByIdAndUpdate(userId, {
    twoFactorChallengeTokenHash: hashToken(rawToken),
    twoFactorChallengeExpires: expires,
  });

  return rawToken;
}

/** Resolves a raw challenge token to its user, or null if invalid/expired. */
export function resolveChallengeToken(rawToken: string) {
  return User.findOne({
    twoFactorChallengeTokenHash: hashToken(rawToken),
    twoFactorChallengeExpires: { $gt: new Date() },
  });
}

/** Invalidates a challenge token after it's been used (success or abandoned). */
export async function clearChallengeToken(userId: Types.ObjectId | string): Promise<void> {
  await User.findByIdAndUpdate(userId, {
    twoFactorChallengeTokenHash: null,
    twoFactorChallengeExpires: null,
  });
}
