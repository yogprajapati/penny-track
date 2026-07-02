import { NextResponse, type NextRequest } from "next/server";

import connectDB from "@/lib/db/connect";
import User from "@/lib/db/models/User";
import { seedDefaultCategories } from "@/lib/db/default-categories";
import { isDuplicateKeyError } from "@/lib/db/errors";
import { hashPassword } from "@/lib/auth/password";
import { registerSchema } from "@/lib/validations/auth";
import { errorResponse, zodErrorResponse } from "@/lib/api/response";

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return errorResponse("Invalid JSON body");
  }

  const parsed = registerSchema.safeParse(body);
  if (!parsed.success) {
    return zodErrorResponse(parsed.error);
  }

  const { name, email, password } = parsed.data;

  await connectDB();

  const existingUser = await User.findOne({ email });
  if (existingUser) {
    return errorResponse("An account with this email already exists", 409);
  }

  const hashedPassword = await hashPassword(password);

  try {
    const user = await User.create({
      name,
      email,
      password: hashedPassword,
      provider: "credentials",
    });
    await seedDefaultCategories(user._id);
  } catch (error) {
    // Guards against a race between the findOne check and create() above.
    if (isDuplicateKeyError(error)) {
      return errorResponse("An account with this email already exists", 409);
    }
    throw error;
  }

  return NextResponse.json(
    { message: "Account created successfully" },
    { status: 201 }
  );
}
