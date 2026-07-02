import { NextResponse, type NextRequest } from "next/server";

import connectDB from "@/lib/db/connect";
import User from "@/lib/db/models/User";
import { createResetToken } from "@/lib/auth/tokens";
import { forgotPasswordSchema } from "@/lib/validations/auth";
import { sendEmail } from "@/lib/email/mailer";
import { passwordResetTemplate } from "@/lib/email/templates";
import { errorResponse, zodErrorResponse } from "@/lib/api/response";

// Always returns the same generic message, whether or not the email exists,
// so this endpoint can't be used to enumerate registered accounts.
const GENERIC_MESSAGE =
  "If an account exists for that email, a password reset link has been sent.";

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return errorResponse("Invalid JSON body");
  }

  const parsed = forgotPasswordSchema.safeParse(body);
  if (!parsed.success) {
    return zodErrorResponse(parsed.error);
  }

  await connectDB();

  const user = await User.findOne({ email: parsed.data.email });

  // Only credentials-based accounts have a password to reset. Silently
  // skipping Google-only accounts (rather than sending them a link that
  // would set a password) keeps "how this account signs in" a deliberate
  // choice made at signup, not a side effect of someone requesting a
  // reset — the same principle already enforced the other way around in
  // auth.ts's signIn callback (Google can't silently attach to an
  // existing credentials account either). The response stays generic
  // either way, so this can't be used to tell Google accounts apart from
  // nonexistent ones.
  if (user && user.provider === "credentials") {
    const { rawToken, hashedToken, expires } = createResetToken();

    user.resetPasswordToken = hashedToken;
    user.resetPasswordExpires = expires;
    await user.save();

    const resetUrl = `${process.env.NEXTAUTH_URL}/reset-password/${rawToken}`;
    const { subject, html } = passwordResetTemplate(resetUrl);

    await sendEmail({ to: user.email, subject, html });
  }

  return NextResponse.json({ message: GENERIC_MESSAGE }, { status: 200 });
}
