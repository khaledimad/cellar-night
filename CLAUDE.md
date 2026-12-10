@AGENTS.md

# Who's at the Cellar

## What this is

Who's at the Cellar is for comedy fans who want to catch their favourite comedians at the Comedy Cellar in New York without checking the lineup page every day. A signed-in user follows comedians, sees only the upcoming shows those comedians are on (each with a link to the Cellar's own booking page), gets an email when a followed comedian whose bell is on is added to a lineup, checks one night with seats left, and can ask a chat about the lineups and the last two years of who played.

Picking a comedian offers Follow (on the list, no emails) or Email me (follow with emails on); the bell on each followed comedian switches their emails later without unfollowing. A visitor's star, the chat and a typed name that is not in the list follow with emails on. There is no separate favourites list, alert list or settings screen; the only global setting is the email frequency switch on My shows.

- Repo: https://github.com/khaledimad/cellar-night
- Live address: https://www.whosatthecellar.com

## Stack

- Next.js 16 App Router, TypeScript, Tailwind, npm.
- Supabase Auth (email and password) and Postgres, read and written through Drizzle on the server.
- Claude Haiku 5.5 (`claude-haiku-5-5`) for the chat, with tools.
- Nodemailer for the alert email, sent through Resend from the site's own address (`lib/mail.ts` picks the account; Gmail is the fallback when the Resend settings are absent).
- The database's scheduler (`pg_cron` job `cellar-refresh`, with `pg_net`) calls the refresh route every 30 minutes. GitHub Actions calls it too as a backup, and an hourly watchdog there calls the health route.
- Vercel hosts the app.

## Folder map

| Path | Holds |
|---|---|
| `proxy.ts` | Route guard: a signed-out visitor sees All lineups (`/` sends them there), gets a 401 on `/api/`, and goes to `/login` for anything else. The rule is `signedOutRoute` in `lib/access.ts` |
| `app/login` | Sign-up and sign-in page |
| `app/auth` | Auth server actions: `signUp`, `signIn`, `signOut` |
| `app/(app)` | My shows (`/`, signed-in) and All lineups (`/lineups`, open to visitors). The layout mounts the chat panel (`components/chat-panel.tsx`) for signed-in users |
| `app/api/ask` | The chat: checks the signed-in user, streams the answer as one JSON object per line |
| `app/unfollow` | "Stop emails about X" page from the alert email: turns that comedian's bell off and keeps the follow; works without sign-in, checked by a signed code |
| `app/api/ingest` | Protected refresh route |
| `app/actions` | Server actions for starring and for the email frequency switch |
| `components` | UI parts |
| `lib/supabase` | Server and browser Supabase clients (auth only) |
| `lib/db` | Drizzle client (`index.ts`) and table definitions (`schema.ts`) |
| `lib/names.ts` | `normalizeName`, the only way names are matched |
| `lib/booking.ts` | `bookingUrl` and `nyEpochSeconds` |
| `lib/ingest` | Lineup feed fetch, HTML parse, upsert; `stale.ts` picks stored shows the page no longer lists; `on-visit.ts` refreshes on a page visit when data is old |
| `lib/alerts` | Finds new appearances for starred comedians and sends the email; `links.ts` signs the stop-email links; `daily.ts` decides when a once-a-day user is due |
| `lib/seats` | Booking feed fetch and seat counts |
| `lib/queries` | Read queries and star/follow functions; plain arguments, no cookies |
| `lib/chat` | Chat tool loop and tools (`index.ts`), sign-in and hourly limit plus the question log (`guard.ts`), which shows may be drawn as cards (`cards.ts`) |
| `lib/history` | Mapping from the old scraper's tables, used for the one-off two-year load |
| `drizzle` | Generated SQL migrations |
| `tests` | Vitest tests |
| `lib/health` | Stale check: threshold from the last 14 days of refresh gaps |
| `lib/mail.ts` | `mailSettings`: which account sends the app's email |
| `lib/ops` | `notifyOwner`, the email to the app owner about a problem |
| `app/api/health` | Protected health route: 503 and an owner email when lineups are stale |
| `.github/workflows` | The backup refresh timer and the hourly watchdog |

Tables are defined in `lib/db/schema.ts`; migrations live in `drizzle/`.

## Commands

```bash
npm install
npm run dev                 # dev server
npm run build               # production build
npx tsc --noEmit            # type check
npx vitest run              # tests
npx drizzle-kit generate    # write a migration from schema.ts
npx drizzle-kit migrate     # apply migrations over DIRECT_URL
# trigger a refresh by hand
curl -s -X POST "$APP_URL/api/ingest" -H "x-ingest-secret: $INGEST_SECRET"
```

## Data model

| Table | What | Unique key |
|---|---|---|
| `rooms` | A room or show title, raw and cleaned | raw_name |
| `comedians` | A comedian as billed, with the cleaned name | name_norm |
| `shows` | One show: listed date, billed time, true start, room, seat counts | show_date, show_time, room_id |
| `appearances` | A comedian on a show, with bill position | show_id, comedian_id |
| `favourites` | A user's star on a comedian | user_id, comedian_id |
| `alerts_sent` | An alert already emailed | user_id, show_id, comedian_id |
| `user_settings` | A user's email frequency (`now` or `daily`) and last daily send | user_id |
| `chat_log` | One chat question: text, tools used, token counts, ok | id |
| `ingest_runs` | One row per refresh | id |

- A follow sends email only while `alerts_on` is true. `starComedian` sets it to the caller's choice, also on an existing follow; `followByName` (chat, typed names) leaves an existing follow's setting alone.
- Seat counts sit on the show row and are null until the booking feed has been read. A show is full when `capacity - booked < 1`.
- The booking link is built by `bookingUrl` from the listed date and billed time, never taken from the lineup feed.
- `show_date` is the listed date; `starts_at` is the true start in New York (one day later when the billed time is before 5:00 am) and is used only for ordering and "upcoming".
- Raw billed text is kept beside the cleaned value.

## Conventions

- This Next.js version differs from older ones: read `node_modules/next/dist/docs/` before using an API.
- `proxy.ts` exporting `proxy`, not `middleware.ts`.
- `cacheComponents` is on: anything reading cookies, the database or search params sits under `Suspense`. Do not use `export const dynamic`.
- `cookies()` is async.
- A local copy pointed at the live database runs with `REFRESH_ON_VISIT=off` so that opening a page never starts a refresh or sends email.
- Every server action checks the signed-in user on the server, except the auth actions and the stop-email action (checked by its signed code).
- Tables are never read from the browser; nothing uses the Supabase data API.
- Ingest upserts, and removes an appearance only when the show's lineup came back with names and no longer lists that comedian; a second run with no feed change adds and removes 0 rows.
- Name matching goes through `normalizeName`; no fuzzy matching.
- Shows that have started are history (two years, loaded once). Every query for pages or alerts filters to upcoming shows; a new query must say which side it reads.
- The chat may draw a show card only for a show id that `search_shows` or `my_shows` returned in the same answer.
- Stop-email links are signed with `INGEST_SECRET`; rotating it breaks links already sent.
- A signed-out call to an `/api/` path gets a 401 from `proxy.ts`, not a redirect.
- `/lineups` is the only page a visitor can open: it uses `getOptionalUser`; every other page uses `getCurrentUser`, and so does every server action except sign-in, sign-up, sign-out and the signed stop-email action. A visitor's page view never starts a refresh.
- postgres.js with `prepare: false` on the pooled connection.
- A deploy is reported as live only after a signed-in browser check: sign in on the live address with the test user in Playwright and read the All lineups tab's "Lineups updated" line. A curl of the routes alone is not enough. Then signed out: open `/`, confirm it lands on All lineups and that a star there links to `/login?follow=<id>`.

## Env vars (names only)

| Name | For |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project address |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Browser-safe Supabase key, auth only |
| `DATABASE_URL` | Pooled Postgres connection (port 6543), used by the app |
| `DIRECT_URL` | Direct Postgres connection (port 5432), used for migrations |
| `ANTHROPIC_API_KEY` | Claude API key for the chat |
| `INGEST_SECRET` | Secret the refresh route expects in `x-ingest-secret` |
| `RESEND_API_KEY` | Key for Resend, the service that sends the email |
| `MAIL_FROM` | Address the alert email comes from, the bare address only (`alerts@whosatthecellar.com`). Used only when `RESEND_API_KEY` is also set |
| `GMAIL_SMTP_USER` | Gmail account: sends owner problem emails (and receives them by default), and is the fallback sender for alerts when the two above are unset |
| `GMAIL_APP_PASSWORD` | App password for that account |
| `OWNER_EMAIL` | Optional. Where owner problem emails go; defaults to `GMAIL_SMTP_USER` |
| `APP_URL` | Public address of the app |

Never commit `.env.local`; never log a value.

## Known limits

See "What is incomplete" in README.md.
