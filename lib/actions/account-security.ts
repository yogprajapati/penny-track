"use server";

import { revalidatePath } from "next/cache";

import connectDB from "@/lib/db/connect";
import User from "@/lib/db/models/User";
import { requireUserId } from "@/lib/auth/current-user";
import { verifyPassword } from "@/lib/auth/password";
import { issueOtp, verifyAndConsumeOtp } from "@/lib/auth/otp-flow";
import { generateRecoveryCodes, hashRecoveryCode } from "@/lib/auth/otp";
import { authErrorMessage } from "@/lib/auth/error-codes";
import { otpSchema } from "@/lib/validations/two-factor";
import { toActionError, type ActionResult } from "@/lib/actions/errors";

export async function requestTwoFactorOtp(): Promise<ActionResult> {
  try {
    const userId = await requireUserId();
    await connectDB();

    const user = await User.findById(userId);
    if (!user) {
      return { success: false, error: "Account not found" };
    }

    return issueOtp(user._id, user.email);
  } catch (error) {
    return { success: false, error: toActionError(error) };
  }
}

type EnableTwoFactorResult =
  | { success: true; recoveryCodes: string[] }
  | { success: false; error: string };

/** Confirms the OTP sent by `requestTwoFactorOtp`, turns 2FA on, and issues recovery codes. */
export async function confirmEnableTwoFactor(otpInput: unknown): Promise<EnableTwoFactorResult> {
  try {
    const userId = await requireUserId();
    const otp = otpSchema.parse(otpInput);

    await connectDB();

    const verification = await verifyAndConsumeOtp(userId, otp);
    if (!verification.ok) {
      return { success: false, error: authErrorMessage(verification.code) };
    }

    const recoveryCodes = generateRecoveryCodes();
    await User.findByIdAndUpdate(userId, {
      twoFactorEnabled: true,
      twoFactorRecoveryCodes: recoveryCodes.map(hashRecoveryCode),
    });

    revalidatePath("/settings");
    return { success: true, recoveryCodes };
  } catch (error) {
    return { success: false, error: toActionError(error) };
  }
}

/** Disables 2FA. Requires the current password plus a fresh OTP, since this removes a security control. */
export async function disableTwoFactor(input: { password: string; otp: string }): Promise<ActionResult> {
  try {
    const userId = await requireUserId();
    const otp = otpSchema.parse(input.otp);

    await connectDB();
    const user = await User.findById(userId).select("+password");
    if (!user || !user.password) {
      return { success: false, error: "Account not found" };
    }

    const isValidPassword = await verifyPassword(input.password, user.password);
    if (!isValidPassword) {
      return { success: false, error: "Incorrect password" };
    }

    const verification = await verifyAndConsumeOtp(userId, otp);
    if (!verification.ok) {
      return { success: false, error: authErrorMessage(verification.code) };
    }

    await User.findByIdAndUpdate(userId, {
      twoFactorEnabled: false,
      twoFactorRecoveryCodes: [],
    });

    revalidatePath("/settings");
    return { success: true };
  } catch (error) {
    return { success: false, error: toActionError(error) };
  }
}
