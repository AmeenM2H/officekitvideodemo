# OfficeKit Video Guide — Setup

## Quick start

1. Fill in `.env` with your Supabase keys (already configured)
2. **Run SQL in Supabase** (one-time): open [Supabase SQL Editor](https://supabase.com/dashboard/project/txsvllmhonsststpqbxw/sql/new) and paste + run:
   - `supabase/complete_setup.sql`
   - `supabase/migrations/004_profile_password_auth.sql`
3. Then run:

```bash
npm install
npm run setup:remote
npm run dev
```

If you have direct database access (IPv6 or pooler URL from dashboard):

```bash
npm run setup
```

## Default admin credentials

Stored in the `profiles` table (plain text password, role-based):

| Field | Value |
|---|---|
| Email | `admin@officekit.com` |
| Password | `OfficeKit@2026` |

Sign in at `/admin/login`. Admins can create more users at `/admin/users`.

## What setup does

1. **complete_setup.sql** — fixes database permissions + seeds admin password in profiles
2. **004_profile_password_auth.sql** — adds password column, login RPCs, admin session auth
3. **setup:remote** — creates/resets admin profile with password, seeds sample videos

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

## User flow

1. Type on home page → live suggestions dropdown
2. Click suggestion or press Search → results page
3. Best match video plays at top
4. Related questions and more videos below

## Admin flow

1. Login at `/admin/login` with credentials from the `profiles` table
2. Manage users at `/admin/users` (create email + plain password + role)
3. Upload video → Cloudinary stores file, Supabase stores metadata + questions

## Troubleshooting

| Issue | Fix |
|---|---|
| Admin login fails | Run `004_profile_password_auth.sql`, then set password on profiles row |
| Admin login works but upload fails | Run `supabase/complete_setup.sql` in SQL Editor |
| No search results | Run `npm run setup:remote` to seed sample videos |
| "Invalid API key" | Set `VITE_SUPABASE_ANON_KEY` in `.env` |
| `npm install` fails (disk full) | Free disk space, then reinstall |
| Direct DB migration fails | Use pooler URL from Supabase Dashboard → Connect |
