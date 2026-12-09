# To-Do List Web App

**Live app:** https://task-bhpa.vercel.app

A simple to-do list app with user accounts. Users sign up, create lists, add items and tick them off. Data is stored on the server and is private to each user.

## Stack and hosting

- **Frontend:** React + TypeScript, built with Vite
- **Auth and database:** Supabase (email/password auth, Postgres with row-level security)
- **Hosting:** Vercel

## Run locally

Requirements: Node.js 20+ and a Supabase project (the free tier is fine).

1. Clone the repo and install dependencies:
   ```bash
   npm install
   ```
2. Copy the env template and fill in your Supabase project URL and anon key (Supabase dashboard → Project Settings → API):
   ```bash
   cp .env.example .env.local
   ```
3. Create the database tables: in the Supabase dashboard open **SQL Editor**, paste the contents of [`supabase/migrations/001_init.sql`](supabase/migrations/001_init.sql) and click **Run**. This creates the `lists` and `items` tables with row-level security.
4. (Recommended) In **Authentication → Sign In / Providers → Email**, turn off **Confirm email** so new users can log in right away. If it's on, the app tells new users to check their inbox.
5. Start the dev server:
   ```bash
   npm run dev
   ```

## Features

- **Accounts:** sign up, log in and log out with email and password. The session survives page refreshes. Signed-out visitors are redirected to the login page. Clear errors for wrong credentials, duplicate accounts and empty fields.
- **Lists:** create, rename and delete lists (deleting asks for confirmation). Each list shows how many items are still open.
- **Items:** add, edit (Edit button or double-click), tick off and un-tick, and delete items. Done items are struck through and moved to a "Done" section at the bottom.
- **Data:** everything is stored in Supabase Postgres, so the same lists appear on any browser or device.

## Deploy (Vercel)

1. Import the GitHub repo in Vercel. It detects Vite automatically (build command `npm run build`, output `dist`).
2. Add the environment variables `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in Vercel → Project → Settings → Environment Variables.
3. Deploy. `vercel.json` sends all routes to `index.html` so deep links like `/lists/<id>` work, and adds an HSTS header so browsers always use HTTPS.
4. In Supabase → Authentication → URL Configuration, set **Site URL** to the Vercel URL.

## Security

- Row-level security is enabled on every table. Policies only allow a user to read or change rows where `user_id = auth.uid()`, and items can only be added to the user's own lists. This holds even if someone edits URLs or calls the API directly.
- Passwords are handled by Supabase Auth (hashed with bcrypt); the app never stores them.
- Only the public anon key is used in the browser. No secrets are committed; `.env.local` is gitignored.

## Testing

`scripts/rls_test.py` checks the row-level security against a real Supabase project. It signs up two throwaway users and checks 18 things, including that user B cannot read, rename, edit, delete, add to, or take over user A's lists and items through the API. It uses only the public key from `.env` and needs "Confirm email" turned off:

```bash
set -a; . ./.env; set +a; python3 scripts/rls_test.py
```

It leaves two `rls-test-*@mailinator.com` users behind; delete them in Supabase → Authentication → Users.

## Known issues

None yet.
