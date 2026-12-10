import { mailer, ownerMailSettings } from "@/lib/mail";

// Emails the app owner about an operational problem (stale lineups, a failed
// alert). Goes to OWNER_EMAIL, or to the Gmail account when unset, and is sent
// through Gmail when that is set up (see ownerMailSettings).
// Throws when mail settings are missing or the send fails, so callers can
// surface it through a second channel (a failing HTTP status).
export async function notifyOwner(subject: string, text: string): Promise<void> {
  const mail = ownerMailSettings();
  if (!mail) throw new Error("Mail settings are missing");
  if (!mail.ownerTo) throw new Error("No owner address: set OWNER_EMAIL");
  await mailer(mail).sendMail({
    from: mail.from,
    to: mail.ownerTo,
    subject: `[Who's at the Cellar] ${subject}`,
    text,
  });
}
