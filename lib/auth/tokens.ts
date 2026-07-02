import { randomBytes, createHash } from "crypto";

export const RESET_TOKEN_TTL_MS = 60 * 60 * 1000; // 1 hour

/**
 * Returns the raw token (sent to the user via email) and its SHA-256 hash
 * (stored in the database). Storing only the hash means a leaked database
 * doesn't hand out usable reset tokens.
 */
export function createResetToken() {
  const rawToken = randomBytes(32).toString("hex");
  const hashedToken = hashToken(rawToken);
  const expires = new Date(Date.now() + RESET_TOKEN_TTL_MS);

  return { rawToken, hashedToken, expires };
}

export function hashToken(rawToken: string): string {
  return createHash("sha256").update(rawToken).digest("hex");
}
