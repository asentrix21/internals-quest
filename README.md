# Internals Quest

A small game for learning what's under the hood: **Java internals, data structures, database internals and system design**.

Each level has three parts:

1. **Learn**: a short lesson, with a "Coming from Rails" note where it helps.
2. **Play**: a hands-on simulation with a mission (on interactive levels).
3. **Boss quiz**: pass it to clear the level and earn up to 3 stars.

You earn XP and ranks (Intern → Principal Engineer). Five tracks are split into modules (40 in all): 153 levels and about 2,150 quiz questions. Every module is open; levels unlock in order within a module. Each boss quiz draws a random 4–5 questions from the level's pool (about 15 per level).

Progress is saved in the browser first, so it works offline and without an account. Sign in with your email (a 6-digit code, no password) to sync progress between your laptop and phone through Supabase.

## Tracks

| Track | Levels | Simulations |
|---|---|---|
| ☕ Java Internals | equality & the string pool, stack/heap, GC, HashMap, race conditions, modern Java | HashMap buckets & resizing, a two-thread `count++` race |
| 🌳 Data Structures | Big-O, heaps, LRU cache, trees & tries | heap sift-up/down, LRU eviction |
| 🗄️ Database Internals | pages, indexes, B+ trees, WAL & recovery, isolation, ORMs & N+1 | full scan vs index seek, B+ tree splits, crash recovery |
| 🏗️ System Design | caching, rate limiting, sharding, idempotency, queues, a payment API boss level | token bucket, consistent-hashing ring |

## Run it locally (Windows, macOS or Linux)

Needs Node.js 22 or newer.

```bash
npm install
npm run dev
```

Open the URL it prints (usually http://localhost:5173).

Other scripts:

```bash
npm run check    # type-check + lint
npm run build    # production build into dist/
npm run preview  # serve the production build
```

## Cloud sync with Supabase (optional)

Without these steps the app runs local-only. With them, level progress and practice history follow you across devices.

1. Create a free project at [supabase.com](https://supabase.com).
2. **SQL Editor → New query**: paste `supabase/migrations/001_progress.sql` and run it. It creates the `progress` table, row-level security (each user can only touch their own rows), and a `save_progress` function where stars only ever go up.
   Then a second new query: paste `supabase/migrations/002_practice.sql` and run it. It adds `practice_state` (your review schedule, solved problems, drill scores and streak) with the same row-level security, and a `save_practice` function that refuses to overwrite a newer copy from another device; the app then merges both copies and saves again.
3. **Authentication → Sign In / Providers**: make sure **Email** is enabled.
4. **Authentication → Emails → Templates**: in both **Magic Link** and **Confirm signup**, add the code to the email body, for example:
   ```html
   <p>Your Internals Quest code: <strong>{{ .Token }}</strong></p>
   ```
   The app asks for this code instead of using links, because links on a phone often open in a different browser from the one you're signed in to.
5. **Authentication → URL Configuration**: set **Site URL** to your Render URL.
6. **Project Settings → API Keys**: copy the **Project URL** and the **publishable** key (`sb_publishable_…`; the legacy `anon` key also works).
   Never use the **secret** / `service_role` key in this app. It bypasses row-level security.
7. Local development: copy `.env.example` to `.env.local` (git-ignored) and fill in both values, then restart `npm run dev`.

Free-tier notes: Supabase's built-in email sender only allows a few emails per hour (fine for personal use; add your own SMTP if friends join), and free projects pause after about a week without activity. Resume them from the dashboard.

## Deploy on Render (free static site)

Step-by-step, from a fresh laptop to the app on your phone: see [DEPLOY.md](DEPLOY.md).

1. Push this folder to a GitHub repository.
2. In Render: **New → Blueprint**, then pick the repository. `render.yaml` sets everything up.
   Or manually: **New → Static Site**, build command `npm ci && npm run build`, publish directory `dist`.
3. Add the environment variables `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` in Render (skip them for local-only). Vite bakes them in at build time, so redeploy after changing them.
4. Every push to `main` redeploys.

Static sites on Render don't sleep, so there's no cold start. Netlify, Vercel, Cloudflare Pages and GitHub Pages work too.

## Use it on your phone

Open your Render URL on the phone, then:

- **iPhone (Safari):** Share → **Add to Home Screen**.
- **Android (Chrome):** menu → **Install app** (or **Add to Home screen**).

It opens full-screen like an app. Sign in once on each device with the same email and your progress syncs. The app needs a connection to load; once loaded, progress is saved even if you go offline, and syncs when you're back.

## Project layout

```
src/
  data/levels.ts      tracks, the original levels, and the list of every level (LEVELS)
  data/<track>/       one file per module: <module>.ts (level details) + <module>.quiz.ts (questions)
  data/quizzes.ts     loads a track's quiz questions on demand
  content/            long-form lessons, one Markdown file per level id
  data/modules.ts     the syllabus: modules per track and their planned topics
  data/bank.ts        extra questions per level (quizzes draw a random set)
  sims/               one React component per simulation
  components/         level page, quiz, account panel, tiny markdown renderer
  progress.ts         XP, stars, unlocks, localStorage, merge rules
  useSync.ts          sign-in and local-first sync with Supabase
  lib/supabase.ts     Supabase client (null when env vars are missing)
  App.tsx             map screen and routing (#level-id in the URL)
  index.css           all styles, light and dark
supabase/migrations/  database schema + security policies
```

## What's stored

Per user: their email (in Supabase Auth) and one row per level: `level_id`, `stars` (0–3), `mission` (done or not), `updated_at`. Plus one practice row: for each question you've answered, how often and how many right and when it's next due; which coding problems you've ticked off; your best drill scores; and your streak. Nothing else: no names, no answer text, no tracking. Your drill notes stay on the device.

## Add a level

New levels go in the module file for their track, `src/data/<track>/<module>.ts` (copy an existing one), and are listed in `LEVELS` in `src/data/levels.ts`. Put the level's questions in the matching `<module>.quiz.ts` under the level id, and its long lesson in `src/content/<level-id>.md`. `module` must be an id from `src/data/modules.ts` in the same track; remove the topic from that module's `planned` list.

Quiz files load on demand, one chunk per track (see `vite.config.ts`), so the app starts fast however many questions there are. A question's review history is keyed by its text, so editing a question's wording resets its review schedule.

To make it interactive, write a component in `src/sims/` that takes `{ onGoal }` and calls `onGoal()` when the mission is done, register it in `src/sims/index.ts`, and add `sim` and `mission` to the level.

## What's next

The roadmap lives in `src/data/modules.ts`: each module's `planned` list shows on the map as "coming soon".
All five tracks are complete: Java, Spring & Hibernate, DSA, Database Internals and System Design. New topics go in a module's `planned` list first.

## Stack

React 19, TypeScript, Vite, and `@supabase/supabase-js` for optional sync.
