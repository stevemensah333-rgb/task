# To-Do List Web App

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
3. Start the dev server:
   ```bash
   npm run dev
   ```

## Known issues

None yet.
