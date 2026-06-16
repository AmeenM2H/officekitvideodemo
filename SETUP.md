# OfficeKit Video Guide — Setup

## Quick start (one command)

1. Fill in `.env` with your Supabase **anon key** and **service role key**
2. Run:

```bash
npm install
npm run setup
npm run dev
```

If migrations fail locally, paste `supabase/full_setup.sql` into **Supabase → SQL Editor → Run**, then run `npm run setup` again.

## Default admin credentials

| Field | Value |
|---|---|
| Email | `admin@officekit.com` |
| Password | `OfficeKit@2026` |

Pre-filled on the login page. Created automatically by `npm run setup`.

## What `npm run setup` does

1. Runs SQL migrations (tables, RLS, search functions)
2. Creates admin user with role `admin`
3. Seeds 3 sample published videos with search questions

## Architecture

```
User (public)                    Admin
     │                              │
     ▼                              ▼
  SearchBox                   Upload / Edit
  (live suggestions)          (Cloudinary)
     │                              │
     ▼                              ▼
  search_videos()              Supabase DB
  get_search_suggestions()     videos + questions
     │                              │
     └──────── Published videos ────┘
```

## User search flow

1. Type on home page → **live suggestions dropdown** (questions + titles)
2. Click suggestion or press Search → results page
3. **Best match video** plays at top with title, description, upload date
4. **Related questions** shown below (clickable)
5. **More matching videos** grid below that

## Admin flow

1. Login at `/admin/login`
2. Upload video → Cloudinary stores file, Supabase stores metadata + questions
3. Status defaults to **Published** — immediately searchable by public users

## Cloudinary

Create unsigned upload preset:
- Name: `officekit_unsigned`
- Signing Mode: **Unsigned**

## Manual migration (if setup script fails)

Paste into Supabase SQL Editor, in order:
1. `supabase/migrations/001_initial_schema.sql`
2. `supabase/migrations/002_fix_search_and_suggestions.sql`

## Troubleshooting

| Issue | Fix |
|---|---|
| Search returns nothing | Run `npm run setup` to seed data, or upload videos as admin |
| "Invalid API key" | Set `VITE_SUPABASE_ANON_KEY` in `.env` |
| Admin access denied | Run `npm run setup` or set `role='admin'` in profiles table |
| Cloudinary upload fails | Create unsigned preset `officekit_unsigned` |
