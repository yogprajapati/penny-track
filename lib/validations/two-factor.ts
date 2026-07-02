import { z } from "zod";

export const otpSchema = z
  .string()
  .trim()
  .regex(/^\d{6}$/, "Enter the 6-digit code");

export const recoveryCodeSchema = z
  .string()
  .trim()
  .min(1, "Enter a recovery code");

export const beginLoginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

export type BeginLoginInput = z.infer<typeof beginLoginSchema>;

export const challengeTokenSchema = z.string().trim().min(1, "Session expired — please sign in again");
