import nodemailer from "nodemailer";

const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASSWORD, EMAIL_FROM } = process.env;

const isSmtpConfigured = Boolean(SMTP_HOST && SMTP_PORT && SMTP_USER && SMTP_PASSWORD);

const transporter = isSmtpConfigured
  ? nodemailer.createTransport({
      host: SMTP_HOST,
      port: Number(SMTP_PORT),
      secure: Number(SMTP_PORT) === 465,
      auth: { user: SMTP_USER, pass: SMTP_PASSWORD },
    })
  : null;

type SendEmailOptions = {
  to: string;
  subject: string;
  html: string;
};

/**
 * Sends transactional email via SMTP. Falls back to logging the email to the
 * console when SMTP env vars aren't set, so local development doesn't
 * require a real mail provider to exercise the password reset flow.
 */
export async function sendEmail({ to, subject, html }: SendEmailOptions): Promise<void> {
  if (!transporter) {
    console.warn(
      `[email] SMTP is not configured — printing email instead of sending.\nTo: ${to}\nSubject: ${subject}\n${html}`
    );
    return;
  }

  await transporter.sendMail({
    from: EMAIL_FROM || SMTP_USER,
    to,
    subject,
    html,
  });
}
