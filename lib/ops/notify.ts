import nodemailer from "nodemailer";

// Emails the app owner about an operational problem (stale lineups, a failed
// alert). Goes to OWNER_EMAIL, or to the sending Gmail account when unset.
// Throws when mail settings are missing or the send fails, so callers can
// surface it through a second channel (a failing HTTP status).
export async function notifyOwner(subject: string, text: string): Promise<void> {
  const user = process.env.GMAIL_SMTP_USER;
  const pass = process.env.GMAIL_APP_PASSWORD;
  if (!user || !pass) throw new Error("Mail settings are missing");
  const to = process.env.OWNER_EMAIL || user;
  const transport = nodemailer.createTransport({
    service: "gmail",
    auth: { user, pass },
  });
  await transport.sendMail({
    from: { name: "Who's at the Cellar", address: user },
    to,
    subject: `[Who's at the Cellar] ${subject}`,
    text,
  });
}
