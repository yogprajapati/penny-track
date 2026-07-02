import type { Types } from "mongoose";

import User from "@/lib/db/models/User";
import { LOCKOUT_DURATION_MS, MAX_FAILED_LOGIN_ATTEMPTS } from "@/lib/auth/otp";

export function isLockedOut(user: { lockedUntil?: Date | null }): boolean {
  return Boolean(user.lockedUntil && user.lockedUntil.getTime() > Date.now());
}

export function lockoutRemainingMinutes(user: { lockedUntil?: Date | null }): number {
  if (!user.lockedUntil) return 0;
  return Math.max(1, Math.ceil((user.lockedUntil.getTime() - Date.now()) / 60_000));
}

/**
 * Increments the failed-attempt counter and locks the account once the
 * threshold is hit. Uses an atomic `$inc` (rather than reading a count,
 * adding one in JS, and saving) so concurrent failed attempts — e.g. a
 * brute-force script firing several requests at once — can't race each
 * other into under-counting and skipping the lockout.
 */
export async function recordFailedLogin(userId: Types.ObjectId | string): Promise<void> {
  const updated = await User.findByIdAndUpdate(
    userId,
    { $inc: { failedLoginAttempts: 1 } },
    { new: true }
  ).select("+failedLoginAttempts");

  if (updated && (updated.failedLoginAttempts ?? 0) >= MAX_FAILED_LOGIN_ATTEMPTS) {
    await User.findByIdAndUpdate(userId, {
      lockedUntil: new Date(Date.now() + LOCKOUT_DURATION_MS),
      failedLoginAttempts: 0,
    });
  }
}

export async function resetFailedLogins(userId: Types.ObjectId | string): Promise<void> {
  await User.findByIdAndUpdate(userId, { failedLoginAttempts: 0, lockedUntil: null });
}
