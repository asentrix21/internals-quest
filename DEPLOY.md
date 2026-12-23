# Deploy checklist

From this folder to the app on your phone, on your **personal laptop**. About 30–45 minutes.
You end up with a free Render site, a free Supabase project for sync, and a home-screen app.
Tick each box as you go. The README has more detail on each part.

## 0. Before you start

- [ ] Node 22 or newer: `node -v` (install from nodejs.org if needed)
- [ ] Git: `git --version`
- [ ] Accounts on github.com, render.com and supabase.com (all free)
- [ ] Copy this folder to the personal laptop. Copy only this folder: it holds no work code or data.
      Leave out `node_modules` and `dist` if they're there; they're rebuilt below.
      If the files come from a work device, use a transfer method your employer allows.

## 1. Run it locally

In a terminal in the folder (PowerShell on Windows, Terminal on Mac):

```
npm ci
npm run check
npm run dev
```

- [ ] `npm run check` finishes with no errors
- [ ] http://localhost:5173 shows the map with 153 levels
- [ ] Open a level and answer a quiz question. Open **Practice** and start a Daily 10.

The app works now in local-only mode. Stop it with Ctrl+C.

## 2. Push to GitHub

- [ ] On github.com: **New repository**, name `internals-quest`, **Private**, with no README or .gitignore (the folder has them)
- [ ] In the folder:

```
git init
git add .
git status
```

- [ ] Check that `git status` lists **no** `.env.local`, `node_modules` or `dist`; `.gitignore` excludes them
- [ ] Then:

```
git commit -m "Internals Quest"
git branch -M main
git remote add origin https://github.com/<you>/internals-quest.git
git push -u origin main
```

## 3. Create the Supabase project (sync)

- [ ] supabase.com → **New project**. Pick a region near you and save the database password in your password manager.
- [ ] **SQL Editor → New query**: paste all of `supabase/migrations/001_progress.sql` and **Run**. Expect "Success. No rows returned".
- [ ] **SQL Editor → New query** again: paste all of `supabase/migrations/002_practice.sql` and **Run**. Run 001 first.
- [ ] **Table Editor**: you see `progress` and `practice_state`. Both show RLS enabled.
- [ ] **Authentication → Sign In / Providers**: **Email** is enabled.
- [ ] **Authentication → Emails → Templates**: in **Magic Link** and in **Confirm signup**, add the code to the body:
      `<p>Your Internals Quest code: <strong>{{ .Token }}</strong></p>`
- [ ] **Project Settings → API Keys**: copy the **Project URL** and the **publishable** key (`sb_publishable_…`).
      Never use the **secret** / `service_role` key in this app: it bypasses row-level security.

## 4. Deploy on Render

- [ ] render.com → **New → Blueprint** → connect GitHub → pick `internals-quest`. Render reads `render.yaml`.
- [ ] When it asks for environment variables, set:
  - `VITE_SUPABASE_URL` = the Project URL
  - `VITE_SUPABASE_PUBLISHABLE_KEY` = the publishable key
- [ ] Wait for the first deploy to go **Live**, then open the `https://internals-quest-….onrender.com` URL
- [ ] Back in Supabase, **Authentication → URL Configuration**: set **Site URL** to that Render URL

If you change the environment variables later, use **Manual Deploy → Clear build cache & deploy**: Vite bakes them into the build.

## 5. Test sync on the laptop

- [ ] Open the Render URL → account panel → enter your email → type the 6-digit code from the email
- [ ] Clear one level and answer a few practice questions
- [ ] In Supabase **Table Editor**: `progress` has a row for that level, and `practice_state` has one row
- [ ] Reload the page: you're still signed in and the progress is still there

If no email arrives: check spam. The built-in sender allows only a few emails an hour, so wait and try again.

## 6. Put it on your phone

- [ ] Open the Render URL on the phone
  - iPhone (Safari): **Share → Add to Home Screen**
  - Android (Chrome): **⋮ → Install app** (or **Add to Home screen**)
- [ ] Open it from the home screen and sign in with the **same email**
- [ ] The level you cleared on the laptop shows as cleared on the phone
- [ ] Answer a question on the phone, reload on the laptop, and check it synced

## 7. From now on

- Every `git push` to `main` redeploys automatically.
- Supabase pauses free projects after about a week without use. If sign-in stops working, open the dashboard and **Resume** the project. Your data is kept.
- Progress is always saved on the device first, so the app still works while the project is paused. It syncs again once the project is resumed.

## If something goes wrong

| Problem | Fix |
|---|---|
| `npm ci` fails | Check `node -v` is 22+; delete `node_modules` and try again |
| Render build fails | Open the deploy log; usually a Node version issue. `.node-version` pins Node 22 |
| Site loads but there's no sign-in | The env vars are missing or were added after the build: set them, then clear the build cache and deploy |
| Code email has no code | Step 3 template: `{{ .Token }}` must be in **both** templates |
| Signed in but nothing syncs | Check that both migrations ran (step 3), and the browser console for errors |
| Phone shows an old version | Close the app fully and reopen it; on iPhone, remove it and add it to the home screen again |
