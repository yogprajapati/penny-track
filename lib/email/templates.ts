export function passwordResetTemplate(resetUrl: string): { subject: string; html: string } {
  return {
    subject: "Reset your PennyTrack password",
    html: `
      <div style="font-family: sans-serif; max-width: 480px; margin: 0 auto;">
        <h2>Reset your password</h2>
        <p>We received a request to reset your PennyTrack password. This link expires in 1 hour.</p>
        <p>
          <a href="${resetUrl}" style="display:inline-block;padding:10px 20px;background:#171717;color:#fff;border-radius:6px;text-decoration:none;">
            Reset password
          </a>
        </p>
        <p>If you didn't request this, you can safely ignore this email.</p>
      </div>
    `,
  };
}

export function otpTemplate(otp: string): { subject: string; html: string } {
  return {
    subject: `${otp} is your PennyTrack verification code`,
    html: `
      <div style="font-family: sans-serif; max-width: 480px; margin: 0 auto;">
        <h2>Your verification code</h2>
        <p>Enter this code to finish signing in. It expires in 5 minutes.</p>
        <p style="font-size: 32px; font-weight: 700; letter-spacing: 8px; margin: 24px 0;">${otp}</p>
        <p>If you didn't try to sign in, you can safely ignore this email.</p>
      </div>
    `,
  };
}
