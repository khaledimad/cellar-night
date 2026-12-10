# Who's at the Cellar

For comedy fans who want to catch their favourite comedians at the Comedy Cellar in New York. Follow the comedians you love, pick who you want emails about, and skip the searching: the alerts come to you.

The Cellar posts its lineups a few days ahead and they change often. Finding out that someone you love is on means checking the lineup page every day. Who's at the Cellar checks it for you.

## Links

- Live app: https://www.whosatthecellar.com
- Repo: https://github.com/khaledimad/cellar-night

## What works

- **Sign up, sign in and sign out** with email and password. All lineups is open to anyone; tapping a star there opens sign-up and follows that comedian once the account exists. My shows and the chat need an account.
- **My shows.** Search every comedian in the lineups held (two years loaded), each with photo, credits and how many upcoming shows they are on. Follow one and see only the upcoming shows your comedians are on, each with a Book button that opens the Cellar's own booking page for that show. Sold-out shows can be hidden. Secret pop-up shows can be followed like a comedian. A name that is not billed yet can be followed anyway.
- **Alert email.** Picking a comedian gives two choices: Follow (on your list and My shows, no emails) or Email me (the same, plus emails). Each followed comedian has a bell that switches their emails on or off later. When a comedian whose bell is on is added to a lineup, you get one email, with a section per comedian and a card per new show: date, time, room, seats left and a Reserve button (Standby details when the show is full). A switch on My shows picks Right away or Once a day (9 am New York; a show starting within 24 hours is still sent at once). Each section has a "Stop emails about" link that works without signing in: open it, then press one button. It turns that comedian's bell off and keeps the follow. The same show is never sent twice.
- **All lineups.** One night at a time for every date with a posted show: each show with seats left and a Book button, and every comedian on it with photo, credits, how often they played in two years, a star to follow and a bell for emails. A switch hides sold-out shows.
- **Ask the Cellar.** A chat that opens from the corner of every page and keeps the conversation while you move between tabs. Answers appear as they are written. It answers questions about the upcoming lineups ("who is on Wednesday with seats left?") and about the last two years ("how often does Michael Che play?", "who are the regulars?"), can follow a comedian for you, and shows the shows it recommends as cards with seats left and a Book button. "Plan my night" is one tap. It answers only from the database and can only show a show it has just looked up. Every question is saved with the look-ups used and the token counts; the limit is 20 questions an hour per user.
- **Two years of history.** Lineups back to December 2024 were loaded from an earlier collector, so the search list, the lineups and the chat know who played, when and how often.
- **Lineups stay true to the Cellar's page.** A comedian the Cellar takes off a lineup comes off here on the next refresh, and placeholder text such as "More to be announced" is never saved as a comedian. A page that comes back empty removes nothing.
- **Saves to a phone's home screen** like an app. It is a website; there is nothing to install from a store.
- **Refresh every 30 minutes.** The database's own scheduler calls the refresh every 30 minutes, which reloads every date the Cellar's lineup feed holds, then the seat counts from its booking feed. A GitHub timer stays as a backup. Opening the app also starts a refresh when the data is over 30 minutes old. A show the Cellar's page no longer lists is removed, and a show listed twice under two spellings of a room is merged.
- **The owner hears about problems first.** An hourly check emails the owner when there has been no good refresh for longer than the app's own recent norm (the 90th-percentile gap between good refreshes over the last 14 days, never under 2 hours), and the Lineups tab says the lineups may be out of date. A failed alert email is reported to the owner and retried on later refreshes for up to 48 hours.

## What is incomplete

- **Alerts cover additions only.** There is no email when a show sells out, is cancelled, or a comedian is removed.
- **Seat counts depend on the booking feed.** A show the booking feed does not list shows no seat status rather than a guess.
- **Names are matched exactly after cleanup.** "Louis C.K." and "Louis CK" are the same person; a misspelled name followed in advance will not match a later billing.
- **No password reset and no email confirmation.**
- **The chat's conversation lives in the browser tab.** Closing the tab ends it; saved questions are for the owner's log, not shown back to the user.
- **Stop-email links depend on one secret.** They are signed with `INGEST_SECRET`; changing that secret breaks links in emails already sent.
- **Emails go out from alerts@whosatthecellar.com through Resend's free plan**, which allows 100 emails a day and 3,000 a month. Past that, sends fail until the next day. Nobody reads replies to that address.
- **The refresh runs on a fixed 30-minute beat.** It does not speed up when the Cellar is posting; the stale threshold does adjust by itself.

## Future releases

- A weekly digest email.
- More clubs.
- Email when a starred comedian's show changes or is dropped.

## How to run

```bash
npm install
cp .env.example .env.local   # then fill in the values
npx drizzle-kit migrate      # create the tables
npm run dev
```

Load the lineups once the app is running:

```bash
curl -X POST "$APP_URL/api/ingest" -H "x-ingest-secret: $INGEST_SECRET"
```

Tests: `npx vitest run`. Type check: `npx tsc --noEmit`.

The backup refresh timer is `.github/workflows/refresh.yml`; it needs the repo secrets `APP_URL` and `INGEST_SECRET`.

## Data model

- `comedians` and `rooms` keep the billed text beside a cleaned value used for matching.
- `shows` is one show on one night: listed date, billed time, true start time, room, and seat counts once the booking feed has been read.
- `appearances` links a comedian to a show, with the order on the bill.
- `favourites` is a user's star on a comedian; `alerts_on` (the bell) says whether emails about them are on.
- `alerts_sent` records every alert already emailed, and `ingest_runs` records each refresh.
- `user_settings` holds each user's email frequency; `chat_log` holds each chat question with the look-ups used and token counts.

## How it fits together

- Next.js 16 (App Router) on Vercel; Supabase for sign-in and Postgres; Drizzle for every read and write, on the server only.
- `lib/ingest` fetches and parses the lineup feed and upserts it; `lib/alerts` emails users about new appearances of starred comedians; `lib/seats` reads seats left.
- `lib/queries` holds the read queries and the star and follow functions, shared by the pages and by the chat's tools.
- `lib/chat` runs Claude Haiku 5.5 with tools: search shows, who is on, my shows, follow a comedian, a comedian's history, the regulars, and show cards. `app/api/ask` sends the answer to the page as it is written.
- `lib/history` maps the earlier collector's tables to this app's; it was used once for the two-year load.

## AI tools used

- Claude Code wrote the code.
- Claude Haiku 5.5 answers questions in Ask the Cellar.
