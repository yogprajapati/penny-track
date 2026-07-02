import NextAuth, { CredentialsSignin } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";

import { authConfig } from "@/auth.config";
import connectDB from "@/lib/db/connect";
import User from "@/lib/db/models/User";
import { seedDefaultCategories } from "@/lib/db/default-categories";
import { verifyPassword } from "@/lib/auth/password";
import { verifyAndConsumeOtp, verifyAndConsumeRecoveryCode } from "@/lib/auth/otp-flow";
import { clearChallengeToken, resolveChallengeToken } from "@/lib/auth/challenge";
import { isLockedOut, recordFailedLogin, resetFailedLogins } from "@/lib/auth/login-attempts";
import { AUTH_ERROR_CODES, type AuthErrorCode } from "@/lib/auth/error-codes";
import { loginSchema } from "@/lib/validations/auth";
import { otpSchema } from "@/lib/validations/two-factor";

/**
 * `authorize()` returning `null` produces a generic, code-less
 * "CredentialsSignin" error — the client can't tell wrong-password apart
 * from expired-OTP apart from account-locked. Throwing this instead sets a
 * `code` query param the client reads via `signIn()`'s return value, so
 * the UI can show the actual reason (see lib/auth/error-codes.ts).
 */
class AuthorizeError extends CredentialsSignin {
  constructor(code: AuthErrorCode) {
    super();
    this.code = code;
  }
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [
    Google({
      clientId: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    }),
    Credentials({
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
        otp: { label: "One-time code", type: "text" },
        recoveryCode: { label: "Recovery code", type: "text" },
        // Present only for step 2 of a 2FA login — see
        // lib/auth/challenge.ts and components/auth/two-factor-step.tsx.
        challengeToken: { label: "Challenge token", type: "text" },
      },
      async authorize(credentials) {
        await connectDB();

        const challengeToken =
          typeof credentials?.challengeToken === "string" ? credentials.challengeToken : "";

        // --- Step 2: verifying a pending 2FA login ---
        // The password was already checked when `beginLogin` issued this
        // token, so it isn't re-submitted here at all — the token itself
        // proves that already happened.
        if (challengeToken) {
          const user = await resolveChallengeToken(challengeToken);
          if (!user) {
            throw new AuthorizeError(AUTH_ERROR_CODES.ChallengeExpired);
          }

          const recoveryCode =
            typeof credentials?.recoveryCode === "string" ? credentials.recoveryCode.trim() : "";

          if (recoveryCode) {
            const result = await verifyAndConsumeRecoveryCode(user._id, recoveryCode);
            if (!result.ok) throw new AuthorizeError(result.code);
          } else {
            const otpParsed = otpSchema.safeParse(credentials?.otp);
            if (!otpParsed.success) throw new AuthorizeError(AUTH_ERROR_CODES.OtpIncorrect);

            const result = await verifyAndConsumeOtp(user._id, otpParsed.data);
            if (!result.ok) throw new AuthorizeError(result.code);
          }

          await clearChallengeToken(user._id);

          return {
            id: user._id.toString(),
            name: user.name,
            email: user.email,
            image: user.image ?? null,
          };
        }

        // --- Step 1 (or the whole flow, for non-2FA accounts): plain
        // email + password ---
        const parsed = loginSchema.safeParse(credentials);
        if (!parsed.success) {
          return null;
        }

        const user = await User.findOne({ email: parsed.data.email }).select(
          "+password +failedLoginAttempts +lockedUntil"
        );

        if (!user || !user.password) {
          throw new AuthorizeError(AUTH_ERROR_CODES.InvalidCredentials);
        }

        // Locked accounts fail closed regardless of password correctness —
        // this is what makes the lockout actually stop a brute-force loop.
        if (isLockedOut(user)) {
          throw new AuthorizeError(AUTH_ERROR_CODES.AccountLocked);
        }

        const isValid = await verifyPassword(parsed.data.password, user.password);
        if (!isValid) {
          await recordFailedLogin(user._id);
          throw new AuthorizeError(AUTH_ERROR_CODES.InvalidCredentials);
        }

        await resetFailedLogins(user._id);

        // Defense in depth: a 2FA-enabled account must complete the
        // challenge-token + OTP flow above. If a request reaches here
        // without a challenge token, the client skipped step 1
        // (`beginLogin`) — reject rather than let a password alone sign
        // in a 2FA-protected account.
        if (user.twoFactorEnabled) {
          throw new AuthorizeError(AUTH_ERROR_CODES.ChallengeExpired);
        }

        return {
          id: user._id.toString(),
          name: user.name,
          email: user.email,
          image: user.image ?? null,
        };
      },
    }),
  ],
  callbacks: {
    ...authConfig.callbacks,
    async signIn({ user, account }) {
      // Credentials users are already fully validated in `authorize` above.
      if (account?.provider !== "google") {
        return true;
      }

      if (!user.email) {
        return false;
      }

      await connectDB();
      const dbUser = await User.findOne({ email: user.email });

      if (!dbUser) {
        const created = await User.create({
          name: user.name ?? "Google User",
          email: user.email,
          image: user.image,
          provider: "google",
          emailVerified: new Date(),
        });
        await seedDefaultCategories(created._id);
        user.id = created._id.toString();
        return true;
      }

      // This email already has a password-based account — don't silently
      // link it to a Google identity, since that would let anyone who
      // controls the Google account (which may not require the same
      // credentials) bypass the user's chosen password/2FA.
      if (dbUser.provider === "credentials") {
        return "/login?error=OAuthEmailInUse";
      }

      // Replace the OAuth profile id with our Mongo _id so downstream
      // callbacks (jwt/session) reference the same user record everywhere.
      user.id = dbUser._id.toString();
      return true;
    },
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user && token.id) {
        session.user.id = token.id as string;
      }
      return session;
    },
  },
});
