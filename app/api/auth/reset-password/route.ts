import { NextResponse, type NextRequest } from "next/server";

import connectDB from "@/lib/db/connect";
import User from "@/lib/db/models/User";
import { hashToken } from "@/lib/auth/tokens";
import { hashPassword } from "@/lib/auth/password";
import { resetPasswordSchema } from "@/lib/validations/auth";
import { errorResponse, zodErrorResponse } from "@/lib/api/response";

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return errorResponse("Invalid JSON body");
  }

  const parsed = resetPasswordSchema.safeParse(body);
  if (!parsed.success) {
    return zodErrorResponse(parsed.error);
  }

  await connectDB();

  const hashedToken = hashToken(parsed.data.token);

  const user = await User.findOne({
    resetPasswordToken: hashedToken,
    resetPasswordExpires: { $gt: new Date() },
  });

  // Defense in depth alongside the same check in the forgot-password route:
  // a Google-only account should never end up with a password, even if a
  // reset token for one somehow exists (e.g. issued before this check was
  // added). Same generic error either way — doesn't hint at the reason.
  if (!user || user.provider !== "credentials") {
    return errorResponse("This reset link is invalid or has expired", 400);
  }

  user.password = await hashPassword(parsed.data.password);
  user.resetPasswordToken = null;
  user.resetPasswordExpires = null;
  await user.save();

  return NextResponse.json(
    { message: "Password reset successfully" },
    { status: 200 }
  );
}
