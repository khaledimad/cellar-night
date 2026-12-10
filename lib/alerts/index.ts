import { and, eq, inArray, or, sql } from "drizzle-orm";
import nodemailer from "nodemailer";
import { db } from "@/lib/db";
import {
  alertsSent,
  appearances,
  comedians,
  favourites,
  rooms,
  shows,
  userSettings,
} from "@/lib/db/schema";
import { tidyCredits } from "@/components/format";
import { bookingUrl } from "@/lib/booking";
import { seatStatus } from "@/lib/queries/seat-status";
import { dailySendsNow } from "./daily";
import { stopUrl } from "./links";
import { notifyOwner } from "@/lib/ops/notify";

export type Pair = {
  userId: string;
  showId: number;
  comedianId: number;
  comedianName: string;
  headshotUrl: string | null;
  credits: string | null;
  showDate: string;
  showTime: string;
  startsAt: Date;
  roomName: string;
  capacity: number | null;
  booked: number | null;
};

export type UserAlert = {
  userId: string;
  pairs: Pair[];
};

export type AlertItem = {
  showId: number;
  comedianId: number;
  comedianName: string;
  headshotUrl: string | null;
  credits: string | null;
  showDate: string;
  showTime: string;
  startsAt: Date;
  room: string;
  capacity: number | null;
  booked: number | null;
};

const COLOR = {
  outer: "#efe7dc",
  page: "#fbf7f2",
  card: "#ffffff",
  text: "#1d1714",
  muted: "#75675c",
  accent: "#d93a2b",
  good: "#1f7a4d",
  line: "#e8ded2",
};
const FONT =
  "-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif";

function formatDate(showDate: string): string {
  return new Date(`${showDate}T12:00:00Z`).toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function plural(n: number, word: string): string {
  return `${n} ${word}${n === 1 ? "" : "s"}`;
}

// One email: a section per comedian, a card per show with seats left and a
// Reserve button, and a link under each comedian to stop emails about them.
export function renderAlertEmail(
  items: AlertItem[],
  opts: { appUrl?: string; userId?: string } = {},
): { subject: string; html: string; text: string } {
  const { appUrl, userId } = opts;
  const sorted = [...items].sort(
    (a, b) => a.startsAt.getTime() - b.startsAt.getTime(),
  );
  const showCount = new Set(sorted.map((i) => i.showId)).size;
  const ids = [...new Set(sorted.map((i) => i.comedianId))];

  const sections = ids.map((id) => {
    const rows = sorted.filter((i) => i.comedianId === id);
    const first = rows[0];
    return {
      name: first.comedianName,
      headshotUrl: first.headshotUrl,
      credits: tidyCredits(first.credits),
      stop: appUrl && userId ? stopUrl(appUrl, userId, id) : null,
      rows: rows.map((i) => {
        const seats = seatStatus({ capacity: i.capacity, booked: i.booked });
        return {
          when: `${formatDate(i.showDate)} · ${i.showTime}`,
          room: i.room,
          seats: seats.kind === "full" ? "Sold out, standby only" : seats.label,
          full: seats.kind === "full",
          url: bookingUrl(i.showDate, i.showTime),
        };
      }),
    };
  });

  const names = sections.map((s) => s.name);
  const headline =
    names.length === 1
      ? `${names[0]} is on ${plural(showCount, "new show")}`
      : `${plural(showCount, "new show")} with ${
          names.length === 2
            ? names.join(" and ")
            : names.length === 3
              ? `${names[0]}, ${names[1]} and ${names[2]}`
              : `${names.slice(0, 2).join(", ")} and ${names.length - 2} more`
        }`;
  const subject = `${headline} at the Comedy Cellar`;
  const footer =
    "You get this because you follow these comedians on Who's at the Cellar.";

  const text = [
    "JUST ADDED",
    headline,
    "",
    ...sections.flatMap((s) => [
      s.name,
      ...s.rows.map(
        (r) => `${r.when}, ${r.room}${r.seats ? `, ${r.seats}` : ""}: ${r.url}`,
      ),
      ...(s.stop ? [`Stop emails about ${s.name}: ${s.stop}`] : []),
      "",
    ]),
    footer,
    ...(appUrl ? [`Manage who you follow: ${appUrl}`] : []),
  ].join("\n");

  const sectionHtml = sections
    .map((s) => {
      const photo = s.headshotUrl
        ? `<td width="56" valign="middle" style="padding-right:12px;"><img src="${escapeHtml(s.headshotUrl)}" width="52" height="52" alt="" style="display:block;border-radius:50%;border:2px solid ${COLOR.accent};"></td>`
        : "";
      const cards = s.rows
        .map(
          (
            r,
          ) => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:10px;background:${COLOR.card};border:1px solid ${COLOR.line};border-radius:14px;">
<tr><td style="padding:14px 16px;">
<div style="font-size:17px;font-weight:bold;color:${COLOR.text};">${escapeHtml(r.when)}</div>
<div style="font-size:13px;color:${COLOR.muted};padding-top:2px;">${escapeHtml(r.room)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:10px;"><tr>
<td valign="middle" style="font-size:14px;font-weight:bold;color:${r.full ? COLOR.accent : COLOR.good};">${escapeHtml(r.seats)}</td>
<td align="right" valign="middle"><a href="${escapeHtml(r.url)}" style="display:inline-block;background:${r.full ? COLOR.card : COLOR.accent};color:${r.full ? COLOR.text : "#ffffff"};border:1px solid ${r.full ? COLOR.line : COLOR.accent};font-size:15px;font-weight:bold;text-decoration:none;white-space:nowrap;padding:10px 22px;border-radius:999px;">${r.full ? "Standby details" : "Reserve"}</a></td>
</tr></table>
</td></tr></table>`,
        )
        .join("\n");
      const stop = s.stop
        ? `<div style="padding-top:10px;font-size:13px;"><a href="${escapeHtml(s.stop)}" style="color:${COLOR.muted};text-decoration:underline;">Stop emails about ${escapeHtml(s.name)}</a></div>`
        : "";
      return `<tr><td style="padding:22px 20px 0 20px;">
<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>${photo}
<td valign="middle"><div style="font-size:18px;font-weight:bold;color:${COLOR.text};">${escapeHtml(s.name)}</div>${
        s.credits
          ? `<div style="font-size:13px;color:${COLOR.muted};padding-top:2px;">${escapeHtml(s.credits)}</div>`
          : ""
      }</td>
</tr></table>
${cards}
${stop}
</td></tr>`;
    })
    .join("\n");

  const html = `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>${escapeHtml(subject)}</title></head>
<body style="margin:0;padding:0;background:${COLOR.outer};">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${COLOR.outer};">
<tr><td align="center" style="padding:16px 10px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px;width:100%;background:${COLOR.page};border:1px solid ${COLOR.line};border-radius:16px;font-family:${FONT};color:${COLOR.text};">
<tr><td style="padding:16px 20px;background:#1b1b1b;border-radius:15px 15px 0 0;font-size:18px;font-weight:bold;color:#ffffff;">Who's at the <span style="color:#ff5a4d;">Cellar</span></td></tr>
<tr><td style="padding:20px 20px 0 20px;">
<div style="font-size:12px;font-weight:bold;letter-spacing:1.5px;text-transform:uppercase;color:${COLOR.accent};">Just added</div>
<div style="font-size:24px;line-height:1.2;font-weight:bold;color:${COLOR.text};padding-top:6px;">${escapeHtml(headline)}</div>
</td></tr>
${sectionHtml}
<tr><td style="padding:22px 20px 22px 20px;"><div style="border-top:1px solid ${COLOR.line};padding-top:14px;font-size:12px;line-height:1.5;color:${COLOR.muted};">${escapeHtml(footer)}${
    appUrl
      ? ` <a href="${escapeHtml(appUrl)}" style="color:${COLOR.muted};text-decoration:underline;">Manage who you follow</a>`
      : ""
  }</div></td></tr>
</table>
</td></tr></table>
</body></html>`;

  return { subject, html, text };
}

export type AlertResult = {
  sent: number;
  failed: { userId: string; reason: string }[];
};

// Sends each user's alert independently. One failure never stops the others,
// and nothing is recorded for a failed user so the next refresh retries it.
export async function deliverAlerts(
  alerts: UserAlert[],
  send: (alert: UserAlert) => Promise<void>,
  record: (alert: UserAlert) => Promise<void>,
): Promise<AlertResult> {
  const result: AlertResult = { sent: 0, failed: [] };
  for (const alert of alerts) {
    try {
      await send(alert);
      await record(alert);
      result.sent += 1;
    } catch (err) {
      result.failed.push({
        userId: alert.userId,
        reason: err instanceof Error ? err.message : String(err),
      });
    }
  }
  return result;
}

// Emails each user who starred a comedian in this run's new appearances, or in
// appearances from the last 48 hours that were never emailed (a retry).
export async function sendAlerts(
  newAppearanceIds: number[],
): Promise<AlertResult> {
  const isNew =
    newAppearanceIds.length > 0
      ? inArray(appearances.id, newAppearanceIds)
      : sql`false`;

  const rows: Pair[] = await db
    .select({
      userId: favourites.userId,
      showId: shows.id,
      comedianId: comedians.id,
      comedianName: comedians.name,
      headshotUrl: comedians.headshotUrl,
      credits: comedians.description,
      showDate: shows.showDate,
      showTime: shows.showTime,
      startsAt: shows.startsAt,
      roomName: rooms.name,
      capacity: shows.capacity,
      booked: shows.booked,
    })
    .from(appearances)
    .innerJoin(favourites, eq(favourites.comedianId, appearances.comedianId))
    .innerJoin(comedians, eq(comedians.id, appearances.comedianId))
    .innerJoin(shows, eq(shows.id, appearances.showId))
    .innerJoin(rooms, eq(rooms.id, shows.roomId))
    .where(
      and(
        or(
          isNew,
          sql`(${appearances.firstSeenAt} > ${favourites.createdAt} and ${appearances.firstSeenAt} > now() - interval '48 hours')`,
        ),
        sql`${shows.startsAt} > now()`,
        sql`not exists (
          select 1 from ${alertsSent} a
          where a.user_id = ${favourites.userId}
            and a.show_id = ${shows.id}
            and a.comedian_id = ${comedians.id}
        )`,
      ),
    );

  if (rows.length === 0) return { sent: 0, failed: [] };

  const byUser = new Map<string, UserAlert>();
  for (const row of rows) {
    let alert = byUser.get(row.userId);
    if (!alert) {
      alert = { userId: row.userId, pairs: [] };
      byUser.set(row.userId, alert);
    }
    alert.pairs.push(row);
  }

  // Once-a-day users wait for the first refresh at or after 9 am New York on
  // a day they have not been emailed, unless a waiting show starts within 24
  // hours. Their other unsent shows stay unsent until then.
  const settings = await db
    .select()
    .from(userSettings)
    .where(inArray(userSettings.userId, [...byUser.keys()]));
  const now = new Date();
  const dailyUsers = new Set<string>();
  for (const row of settings) {
    if (row.alertMode !== "daily") continue;
    const starts = byUser.get(row.userId)?.pairs.map((p) => p.startsAt) ?? [];
    if (dailySendsNow(now, row.lastDailyAt, starts)) dailyUsers.add(row.userId);
    else byUser.delete(row.userId);
  }
  if (byUser.size === 0) return { sent: 0, failed: [] };

  const userIds = [...byUser.keys()];
  const emailRows = (await db.execute(
    sql`select id, email from auth.users where id in (${sql.join(
      userIds.map((id) => sql`${id}::uuid`),
      sql`, `,
    )})`,
  )) as unknown as { id: string; email: string | null }[];
  const emailOf = new Map(emailRows.map((r) => [r.id, r.email]));

  const user = process.env.GMAIL_SMTP_USER;
  const pass = process.env.GMAIL_APP_PASSWORD;
  if (!user || !pass) throw new Error("Mail settings are missing");
  const transport = nodemailer.createTransport({
    service: "gmail",
    auth: { user, pass },
  });

  // The stop links need an address; fall back to the live one if unset.
  const appUrl = (
    process.env.APP_URL || "https://www.whosatthecellar.com"
  ).replace(/\/+$/, "");

  const result = await deliverAlerts(
    [...byUser.values()],
    async (alert) => {
      const to = emailOf.get(alert.userId);
      if (!to) throw new Error("no email address");
      // Claim the pairs before sending, so two refreshes that overlap can
      // never both email the same show. Only pairs this run claimed are sent.
      const claimed = await db
        .insert(alertsSent)
        .values(
          alert.pairs.map((p) => ({
            userId: p.userId,
            showId: p.showId,
            comedianId: p.comedianId,
          })),
        )
        .onConflictDoNothing()
        .returning({
          showId: alertsSent.showId,
          comedianId: alertsSent.comedianId,
        });
      const mine = new Set(claimed.map((c) => `${c.showId}:${c.comedianId}`));
      const pairs = alert.pairs.filter((p) =>
        mine.has(`${p.showId}:${p.comedianId}`),
      );
      if (pairs.length === 0) return;
      try {
        const { subject, text, html } = renderAlertEmail(
          pairs.map((p) => ({
            showId: p.showId,
            comedianId: p.comedianId,
            comedianName: p.comedianName,
            headshotUrl: p.headshotUrl,
            credits: p.credits,
            showDate: p.showDate,
            showTime: p.showTime,
            startsAt: p.startsAt,
            room: p.roomName,
            capacity: p.capacity,
            booked: p.booked,
          })),
          { appUrl, userId: alert.userId },
        );
        await transport.sendMail({
          from: { name: "Who's at the Cellar", address: user },
          to,
          subject,
          text,
          html,
        });
      } catch (err) {
        // Release the claim so the next refresh retries these pairs.
        for (const p of pairs) {
          await db
            .delete(alertsSent)
            .where(
              and(
                eq(alertsSent.userId, p.userId),
                eq(alertsSent.showId, p.showId),
                eq(alertsSent.comedianId, p.comedianId),
              ),
            );
        }
        throw err;
      }
      if (dailyUsers.has(alert.userId)) {
        // The email is out; a failed stamp must not count as a failed send.
        try {
          await db
            .update(userSettings)
            .set({ lastDailyAt: now })
            .where(eq(userSettings.userId, alert.userId));
        } catch (err) {
          console.error("Could not stamp the daily email time", err);
        }
      }
    },
    async () => {
      // Recorded by the claim above.
    },
  );

  // Tell the owner once per failing streak, not on every retry: skip when the
  // previous finished refresh already reported an alert failure.
  let alreadyReported = false;
  if (result.failed.length > 0) {
    const prev = (await db.execute(
      sql`select error from ingest_runs where finished_at is not null order by finished_at desc limit 1`,
    )) as unknown as { error: string | null }[];
    alreadyReported = (prev[0]?.error ?? "").includes("Alerts:");
  }
  if (result.failed.length > 0 && !alreadyReported) {
    try {
      await notifyOwner(
        "Alert emails failed",
        [
          `${result.failed.length} alert email(s) failed in this refresh:`,
          ...result.failed.map((f) => `- user ${f.userId}: ${f.reason}`),
          "",
          "They will be retried on the next refresh for up to 48 hours.",
        ].join("\n"),
      );
    } catch {
      // the owner note is best effort; the failures are also in the refresh result
    }
  }
  return result;
}
