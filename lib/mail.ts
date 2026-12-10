import nodemailer, { type Transporter } from "nodemailer";

const NAME = "Who's at the Cellar";

type Env = Record<string, string | undefined>;

export type MailSettings = {
  transport: Record<string, unknown>;
  from: { name: string; address: string };
  // Where problem emails to the owner go; null when there is nowhere.
  ownerTo: string | null;
};

// Which account sends the app's email. The site's own address through the
// sending service (Resend) when RESEND_API_KEY and MAIL_FROM are both set;
// otherwise the Gmail account. Null when neither is set up.
export function mailSettings(env: Env = process.env): MailSettings | null {
  const gmailUser = env.GMAIL_SMTP_USER;
  const gmailPass = env.GMAIL_APP_PASSWORD;
  const ownerTo = env.OWNER_EMAIL || gmailUser || null;
  if (env.RESEND_API_KEY && env.MAIL_FROM) {
    return {
      transport: {
        host: "smtp.resend.com",
        port: 465,
        secure: true,
        auth: { user: "resend", pass: env.RESEND_API_KEY },
      },
      from: { name: NAME, address: env.MAIL_FROM },
      ownerTo,
    };
  }
  if (gmailUser && gmailPass) {
    return {
      transport: { service: "gmail", auth: { user: gmailUser, pass: gmailPass } },
      from: { name: NAME, address: gmailUser },
      ownerTo,
    };
  }
  return null;
}

// The account for problem emails to the owner. Gmail when it is set up, so a
// full quota or an outage at the sending service cannot hide the problem; the
// owner is the only reader, so the Gmail address showing there is fine.
export function ownerMailSettings(env: Env = process.env): MailSettings | null {
  const { RESEND_API_KEY: _key, MAIL_FROM: _from, ...gmailOnly } = env;
  void _key;
  void _from;
  return mailSettings(gmailOnly) ?? mailSettings(env);
}

export function mailer(settings: MailSettings): Transporter {
  return nodemailer.createTransport(settings.transport);
}
