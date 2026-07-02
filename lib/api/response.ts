import { NextResponse } from "next/server";
import type { ZodError } from "zod";

export function errorResponse(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

export function zodErrorResponse(error: ZodError) {
  const firstIssue = error.issues[0];
  return errorResponse(firstIssue?.message ?? "Invalid input", 422);
}
