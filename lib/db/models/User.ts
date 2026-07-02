import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

const userSchema = new Schema(
  {
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
      minlength: [2, "Name must be at least 2 characters"],
      maxlength: [100, "Name must be at most 100 characters"],
    },
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      trim: true,
      lowercase: true,
      maxlength: [254, "Email must be at most 254 characters"],
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "Invalid email address"],
    },
    // Absent for OAuth-only accounts (e.g. Google sign-in with no password set).
    password: {
      type: String,
      select: false,
    },
    image: {
      type: String,
      default: null,
    },
    emailVerified: {
      type: Date,
      default: null,
    },
    // Tracks how the account was created. Treated as a hard gate in both
    // directions: Google can't silently attach to an existing credentials
    // account (auth.ts signIn callback), and a Google-only account can't
    // pick up a password via forgot-password (that route only issues
    // reset tokens for provider: "credentials"). How an account signs in
    // is a choice made once at signup, not a side effect of either flow.
    provider: {
      type: String,
      enum: ["credentials", "google"],
      default: "credentials",
    },
    resetPasswordToken: {
      type: String,
      select: false,
      default: null,
    },
    resetPasswordExpires: {
      type: Date,
      select: false,
      default: null,
    },

    // --- Two-factor authentication (email OTP) ---
    // Not select:false — checked on every login attempt without needing to
    // opt in to the sensitive fields below.
    twoFactorEnabled: {
      type: Boolean,
      default: false,
    },
    // Stored as plaintext (not hashed) so a "resend" can re-deliver the
    // same code instead of rotating it — see lib/auth/otp-flow.ts.
    twoFactorOtp: {
      type: String,
      select: false,
      default: null,
    },
    twoFactorOtpExpires: {
      type: Date,
      select: false,
      default: null,
    },
    // Failed verification attempts against the *current* OTP — forces a
    // fresh code after too many guesses instead of allowing unlimited tries.
    twoFactorOtpAttempts: {
      type: Number,
      select: false,
      default: 0,
    },
    twoFactorOtpLastSentAt: {
      type: Date,
      select: false,
      default: null,
    },
    // Hashed single-use backup codes, issued when 2FA is enabled.
    twoFactorRecoveryCodes: {
      type: [String],
      select: false,
      default: [],
    },
    // Proves "password already verified" for the duration of a pending
    // login, so the OTP-entry step never needs to hold the password in
    // the browser (and survives a page reload) — see lib/auth/challenge.ts.
    // Stored hashed, like resetPasswordToken.
    twoFactorChallengeTokenHash: {
      type: String,
      select: false,
      default: null,
    },
    twoFactorChallengeExpires: {
      type: Date,
      select: false,
      default: null,
    },

    // --- Login brute-force protection ---
    failedLoginAttempts: {
      type: Number,
      select: false,
      default: 0,
    },
    lockedUntil: {
      type: Date,
      select: false,
      default: null,
    },
  },
  { timestamps: true }
);

userSchema.index({ resetPasswordToken: 1 });

export type UserDoc = InferSchemaType<typeof userSchema>;

export const User: Model<UserDoc> = models.User ?? model<UserDoc>("User", userSchema);

export default User;
