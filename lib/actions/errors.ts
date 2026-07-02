import { ZodError } from "zod";

export type ActionResult = { success: true } | { success: false; error: string };

export function toActionError(error: unknown): string {
  if (error instanceof ZodError) {
    return error.issues[0]?.message ?? "Invalid input";
  }
  if (error instanceof Error) {
    return error.message;
  }
  return "Something went wrong";
}
