// Shared between the server (auth.ts, lib/actions/*) and client (login
// forms) — kept dependency-free so it's safe to import from either side.
export const AUTH_ERROR_CODES = {
  InvalidCredentials: "invalid_credentials",
  AccountLocked: "account_locked",
  OtpNotRequested: "otp_not_requested",
  OtpExpired: "otp_expired",
  OtpTooManyAttempts: "otp_too_many_attempts",
  OtpIncorrect: "otp_incorrect",
  OtpAlreadyUsed: "otp_already_used",
  RecoveryCodeInvalid: "recovery_code_invalid",
  ChallengeExpired: "challenge_expired",
  EmailDeliveryFailed: "email_delivery_failed",
} as const;

export type AuthErrorCode = (typeof AUTH_ERROR_CODES)[keyof typeof AUTH_ERROR_CODES];

export const AUTH_ERROR_MESSAGES: Record<string, string> = {
  [AUTH_ERROR_CODES.InvalidCredentials]: "Invalid email or password",
  [AUTH_ERROR_CODES.AccountLocked]: "Too many failed attempts. Please try again later.",
  [AUTH_ERROR_CODES.OtpNotRequested]:
    "No verification code was requested. Please request a new one.",
  [AUTH_ERROR_CODES.OtpExpired]: "This code has expired. Please request a new one.",
  [AUTH_ERROR_CODES.OtpTooManyAttempts]:
    "Too many incorrect attempts. Please request a new code.",
  [AUTH_ERROR_CODES.OtpIncorrect]: "Incorrect code. Please try again.",
  [AUTH_ERROR_CODES.OtpAlreadyUsed]: "This code was already used. Please request a new one.",
  [AUTH_ERROR_CODES.RecoveryCodeInvalid]: "Invalid or already-used recovery code",
  [AUTH_ERROR_CODES.ChallengeExpired]: "Your session expired. Please sign in again.",
  [AUTH_ERROR_CODES.EmailDeliveryFailed]:
    "We generated your code but couldn't send the email. Please try again shortly.",
};

export function authErrorMessage(code: string | null | undefined): string {
  return (code && AUTH_ERROR_MESSAGES[code]) || "Something went wrong. Please try again.";
}
