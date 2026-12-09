# To-Do List Web App

**Live app:** https://task-bhpa.vercel.app

A simple to-do list app with user accounts. Users sign up, create lists, add items and tick them off. Data is stored on the server and is private to each user.

## Stack and hosting

- **Frontend:** React + TypeScript, built with Vite
- **Auth and database:** Supabase (email/password auth, Postgres with row-level security)
- **Hosting:** Vercel

## Run locally

Requirements: Node.js 20.19+ and a Supabase project (the free tier is fine).

1. Clone the repo and install dependencies:
   ```bash
   npm install
   ```
2. Copy the env template and fill in your Supabase project URL and anon key (Supabase dashboard → Project Settings → API):
   ```bash
   cp .env.example .env.local
   ```
3. Create the database tables: in the Supabase dashboard open **SQL Editor** and run each migration in order (paste → **Run**):
   - [`supabase/migrations/001_init.sql`](supabase/migrations/001_init.sql): `lists` and `items` with row-level security
   - [`supabase/migrations/002_stretch.sql`](supabase/migrations/002_stretch.sql): due dates, item order, list sharing
   - [`supabase/migrations/003_fix_list_select.sql`](supabase/migrations/003_fix_list_select.sql): fixes list creation for databases that ran an earlier version of 002 (harmless otherwise)
4. (Recommended) In **Authentication → Sign In / Providers → Email**, turn off **Confirm email** so new users can log in right away. If it's on, the app tells new users to check their inbox.
5. For password reset, add `http://localhost:5173/**` under **Authentication → URL Configuration → Redirect URLs**.
6. Start the dev server:
   ```bash
   npm run dev
   ```
7. Run the checks (the same ones CI runs):
   ```bash
   npm run typecheck && npm test && npm run build
   ```

## Features

- **Accounts:** sign up, log in and log out with email and password. The session survives page refreshes. Signed-out visitors are redirected to the login page. Clear errors for wrong credentials, duplicate accounts and empty fields.
- **Lists:** create, rename and delete lists (deleting asks for confirmation). Each list shows how many items are still open.
- **Items:** add, edit (Edit button or double-click), tick off and un-tick, and delete items. Done items are struck through and moved to a "Done" section at the bottom.
- **Data:** everything is stored in Supabase Postgres, so the same lists appear on any browser or device.

### Stretch goals

- **Due dates:** optional date when adding or editing an item. Overdue open items get a red marker and an "Overdue" label, and the list header counts them.
- **Drag-and-drop reordering:** drag the ⋮⋮ handle with a mouse or finger, or focus it and use Space plus the arrow keys. The order is saved.
- **Filter and clear completed:** All / Open / Done tabs with counts, and a "Clear completed" button (with confirmation).
- **Password reset by email:** "Forgot password?" on the login page sends a reset link. The request form gives the same response whether or not the account exists.
- **Share a list:** the owner shares a list by email. People it's shared with can view and edit items; only the owner can rename, delete or share the list. Shared users can leave; owners can remove people.
- **CI:** GitHub Actions runs type-checking, unit tests (Vitest) and a production build on every push and pull request.
- **Accessibility:** everything works by keyboard, including reordering. Labelled controls, a skip link, page titles, screen-reader announcements for actions, focus kept inside dialogs, errors linked to their fields, and reduced motion support.
- **Dark mode:** follows the system setting, with a toggle (System → Light → Dark) that remembers your choice.

## Deploy (Vercel)

1. Import the GitHub repo in Vercel. It detects Vite automatically (build command `npm run build`, output `dist`).
2. Add the environment variables `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in Vercel → Project → Settings → Environment Variables.
3. Deploy. `vercel.json` sends all routes to `index.html` so deep links like `/lists/<id>` work, and adds an HSTS header so browsers always use HTTPS.
4. In Supabase → Authentication → URL Configuration, set **Site URL** to the Vercel URL and add `https://<your-app>.vercel.app/**` under **Redirect URLs** (needed for password reset links).

## Security

- Row-level security is enabled on every table. A user can only see a list they own or that was shared with them, and only the owner can rename, delete or share it. Items follow their list. This holds even if someone edits URLs or calls the API directly.
- Column-level privileges stop anyone changing who owns a row or moving an item to another list through the API.
- Sharing goes through a single database function, `share_list()`, which checks that the caller owns the list. Share rows can't be inserted directly.
- Passwords are handled by Supabase Auth (hashed with bcrypt); the app never stores them.
- Only the public anon key is used in the browser. No secrets are committed; `.env.local` is gitignored.

## Testing

`scripts/rls_test.py` checks the row-level security against a real Supabase project. It signs up three throwaway users and checks 40+ things: that user B cannot read, rename, edit, delete, add to, or take over user A's lists and items through the API, and that sharing gives exactly the intended access (a third user C never sees shared data). Requires both migrations. It uses only the public key from `.env` and needs "Confirm email" turned off:

```bash
set -a; . ./.env; set +a; python3 scripts/rls_test.py
```

It leaves three `rls-test-*@mailinator.com` users behind; delete them in Supabase → Authentication → Users.

## Demo account

`scripts/seed_test_account.py` creates a demo account (or reuses an existing one) and adds two sample lists with a mix of done, open and overdue items. It asks for the password interactively:

```bash
set -a; . ./.env; set +a; python3 scripts/seed_test_account.py demo@example.com
```

## Known issues

- Password reset uses Supabase's built-in email sender, which is rate-limited (a few emails per hour) and may land in spam. A custom SMTP provider would fix this for real use.
- Sign-in with Google or GitHub isn't implemented (password reset was chosen for that stretch goal).
