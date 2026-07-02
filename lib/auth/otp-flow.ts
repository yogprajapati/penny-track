import type { Types } from "mongoose";

import User from "@/lib/db/models/User";
import {
  generateOtp,
  hashRecoveryCode,
  MAX_OTP_ATTEMPTS,
  OTP_RESEND_COOLDOWN_MS,
  OTP_TTL_MS,
} from "@/lib/auth/otp";
import { sendEmail } from "@/lib/email/mailer";
import { otpTemplate } from "@/lib/email/templates";
import { AUTH_ERROR_CODES, AUTH_ERROR_MESSAGES, type AuthErrorCode } from "@/lib/auth/error-codes";
import type { ActionResult } from "@/lib/actions/errors";

/**
 * Sends the user's current OTP by email — reusing the existing code if
 * it's still valid, rather than rotating it on every resend, so a user
 * who clicks "resend" gets the same code back. A new code is only
 * generated when there's no valid one yet (first send, or the previous
 * one expired). The resend cooldown is still enforced (and claimed
 * atomically, keyed on the timestamp just read) so this can't be used to
 * spam the mailbox, even though the code content doesn't rotate.
 */
export async function issueOtp(userId: Types.ObjectId | string, email: string): Promise<ActionResult> {
  const user = await User.findById(userId).select(
    "+twoFactorOtp +twoFactorOtpExpires +twoFactorOtpLastSentAt"
  );
  if (!user) {
    return { success: false, error: "Account not found" };
  }

  const now = Date.now();
  if (
    user.twoFactorOtpLastSentAt &&
    now - user.twoFactorOtpLastSentAt.getTime() < OTP_RESEND_COOLDOWN_MS
  ) {
    return { success: false, error: "Please wait before requesting another code" };
  }

  const hasValidOtp =
    user.twoFactorOtp && user.twoFactorOtpExpires && user.twoFactorOtpExpires.getTime() > now;
  const otp = hasValidOtp ? user.twoFactorOtp! : generateOtp();
  const expires = hasValidOtp ? user.twoFactorOtpExpires! : new Date(now + OTP_TTL_MS);

  const previousSentAt = user.twoFactorOtpLastSentAt ?? null;
  const claimedSentAt = new Date();

  const claimed = await User.findOneAndUpdate(
    { _id: userId, twoFactorOtpLastSentAt: previousSentAt },
    {
      twoFactorOtp: otp,
      twoFactorOtpExpires: expires,
      twoFactorOtpAttempts: 0,
      twoFactorOtpLastSentAt: claimedSentAt,
    }
  );

  if (!claimed) {
    // Another request (e.g. a double-click) won the same claim first.
    return { success: false, error: "Please wait before requesting another code" };
  }

  try {
    const { subject, html } = otpTemplate(otp);
    await sendEmail({ to: email, subject, html });
  } catch (error) {
    console.error("[2fa] Failed to send OTP email:", error);
    // The claim above already consumed the resend cooldown slot — since no
    // email actually went out, that would otherwise leave the user stuck
    // waiting out a cooldown for a code they never received. Release it
    // (conditioned on nothing else having claimed it since) so the next
    // attempt isn't blocked.
    await User.updateOne(
      { _id: userId, twoFactorOtpLastSentAt: claimedSentAt },
      { twoFactorOtpLastSentAt: previousSentAt }
    );
    return { success: false, error: AUTH_ERROR_MESSAGES[AUTH_ERROR_CODES.EmailDeliveryFailed] };
  }

  return { success: true };
}

type VerifyResult = { ok: true } | { ok: false; code: AuthErrorCode };

/**
 * Verifies a submitted OTP. Both the "wrong guess" increment and the
 * "correct code" consumption are conditioned, in the update filter, on the
 * code still matching what was just read — a compare-and-swap. That means:
 *  - if the user requested a new code mid-verification, a stale wrong
 *    guess can't corrupt the new challenge's attempt counter, and
 *  - if two requests somehow submit the same correct code concurrently
 *    (e.g. a replayed request), only the first can consume it — the
 *    second's conditioned update matches nothing and reports failure,
 *    so the code can never be used twice.
 */
export async function verifyAndConsumeOtp(
  userId: Types.ObjectId | string,
  otp: string
): Promise<VerifyResult> {
  const user = await User.findById(userId).select(
    "+twoFactorOtp +twoFactorOtpExpires +twoFactorOtpAttempts"
  );

  if (!user?.twoFactorOtp || !user.twoFactorOtpExpires) {
    return { ok: false, code: AUTH_ERROR_CODES.OtpNotRequested };
  }
  if (user.twoFactorOtpExpires.getTime() < Date.now()) {
    return { ok: false, code: AUTH_ERROR_CODES.OtpExpired };
  }
  if ((user.twoFactorOtpAttempts ?? 0) >= MAX_OTP_ATTEMPTS) {
    return { ok: false, code: AUTH_ERROR_CODES.OtpTooManyAttempts };
  }

  if (otp !== user.twoFactorOtp) {
    await User.updateOne(
      { _id: userId, twoFactorOtp: user.twoFactorOtp },
      { $inc: { twoFactorOtpAttempts: 1 } }
    );
    return { ok: false, code: AUTH_ERROR_CODES.OtpIncorrect };
  }

  const consumed = await User.findOneAndUpdate(
    { _id: userId, twoFactorOtp: otp },
    { twoFactorOtp: null, twoFactorOtpExpires: null, twoFactorOtpAttempts: 0 }
  );

  if (!consumed) {
    return { ok: false, code: AUTH_ERROR_CODES.OtpAlreadyUsed };
  }

  return { ok: true };
}

/**
 * Verifies a recovery code and removes it from the pool via an atomic
 * `$pull`, conditioned on the code still being present — so a code can
 * never be consumed by two concurrent requests.
 */
export async function verifyAndConsumeRecoveryCode(
  userId: Types.ObjectId | string,
  code: string
): Promise<VerifyResult> {
  const hashed = hashRecoveryCode(code);

  const updated = await User.findOneAndUpdate(
    { _id: userId, twoFactorRecoveryCodes: hashed },
    { $pull: { twoFactorRecoveryCodes: hashed } }
  );

  if (!updated) {
    return { ok: false, code: AUTH_ERROR_CODES.RecoveryCodeInvalid };
  }

  return { ok: true };
}
