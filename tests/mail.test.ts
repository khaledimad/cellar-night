import { describe, expect, it } from "vitest";
import { mailSettings, ownerMailSettings } from "@/lib/mail";

describe("mailSettings: which account sends the app's email", () => {
  it("uses the site's own address when the sending service is set up", () => {
    const m = mailSettings({
      RESEND_API_KEY: "re_x",
      MAIL_FROM: "alerts@whosatthecellar.com",
      GMAIL_SMTP_USER: "someone@gmail.com",
      GMAIL_APP_PASSWORD: "p",
    });
    expect(m?.from).toEqual({ name: "Who's at the Cellar", address: "alerts@whosatthecellar.com" });
    expect(m?.transport).toMatchObject({ host: "smtp.resend.com", auth: { user: "resend", pass: "re_x" } });
    // problems still reach a real inbox: the sending address cannot receive mail
    expect(m?.ownerTo).toBe("someone@gmail.com");
  });
  it("falls back to Gmail when only Gmail is set up", () => {
    const m = mailSettings({ GMAIL_SMTP_USER: "someone@gmail.com", GMAIL_APP_PASSWORD: "p" });
    expect(m?.from.address).toBe("someone@gmail.com");
    expect(m?.transport).toMatchObject({ service: "gmail" });
  });
  it("needs both halves of the sending service, else Gmail", () => {
    const m = mailSettings({ RESEND_API_KEY: "re_x", GMAIL_SMTP_USER: "a@gmail.com", GMAIL_APP_PASSWORD: "p" });
    expect(m?.from.address).toBe("a@gmail.com");
  });
  it("OWNER_EMAIL wins for problem emails", () => {
    const m = mailSettings({ RESEND_API_KEY: "k", MAIL_FROM: "alerts@x.com", OWNER_EMAIL: "me@x.com" });
    expect(m?.ownerTo).toBe("me@x.com");
  });
  it("is null when nothing is set up", () => {
    expect(mailSettings({})).toBeNull();
    expect(mailSettings({ GMAIL_SMTP_USER: "a@gmail.com" })).toBeNull();
  });
});

describe("ownerMailSettings: which account sends problem emails to the owner", () => {
  it("stays on Gmail when both are set up", () => {
    const m = ownerMailSettings({
      RESEND_API_KEY: "re_x",
      MAIL_FROM: "alerts@whosatthecellar.com",
      GMAIL_SMTP_USER: "someone@gmail.com",
      GMAIL_APP_PASSWORD: "p",
    });
    expect(m?.transport).toMatchObject({ service: "gmail" });
    expect(m?.ownerTo).toBe("someone@gmail.com");
  });
  it("uses the sending service when Gmail is not set up", () => {
    const m = ownerMailSettings({ RESEND_API_KEY: "k", MAIL_FROM: "alerts@x.com", OWNER_EMAIL: "me@x.com" });
    expect(m?.transport).toMatchObject({ host: "smtp.resend.com" });
    expect(m?.ownerTo).toBe("me@x.com");
  });
});
