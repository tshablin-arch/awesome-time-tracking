# CrewClock

Mobile time-tracking for construction crews. Workers clock in/out against a
**job** and a **cost code** so hours roll up for job costing. iOS + Android
from one Expo (React Native) codebase, backed by Supabase (Postgres + Auth).

> v1 scaffold. This is intended to be moved into its own repository.

## What's in v1

- Email/password sign in (accounts created by an admin)
- Clock in: pick a job, pick a cost code, start the timer
- Live running timer; clock out writes the end time
- Timesheet tab: last 7 days of entries + total hours
- Row-level security: workers see only their own entries; admins can read all
- DB guarantees one open entry per worker at a time

**Deliberately not in v1:** GPS/geofencing, crew/foreman batch entry, payroll
& compliance export, an admin web dashboard, offline-first sync. The schema
leaves room for these (e.g. `profiles.role = 'admin'`, admin read policies).

## Tech

| Layer      | Choice                                   |
| ---------- | ---------------------------------------- |
| App        | Expo (React Native) + expo-router + TS   |
| Backend    | Supabase (Postgres, Auth, RLS)           |
| State      | React hooks + Supabase client            |

## Setup

1. **Create a Supabase project** at https://supabase.com.
2. In the SQL editor, run `supabase/schema.sql`, then optionally `supabase/seed.sql`.
3. **Create users** in Dashboard → Authentication → Users (or let them sign up).
   Promote your foreman/office account to admin with the query at the top of
   `seed.sql`. Admins are who you let manage jobs and cost codes.
4. Copy env vars:
   ```bash
   cp .env.example .env
   # fill EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY
   ```
5. Install and run:
   ```bash
   npm install
   npm start        # then press i / a, or scan the QR with Expo Go
   ```

## Project layout

```
app/
├─ src/
│  ├─ app/                 # expo-router routes
│  │  ├─ _layout.tsx       # auth provider + redirect gate
│  │  ├─ sign-in.tsx
│  │  └─ (tabs)/
│  │     ├─ index.tsx      # clock in / out
│  │     └─ entries.tsx    # timesheet + sign out
│  ├─ lib/
│  │  ├─ supabase.ts       # client
│  │  └─ auth.tsx          # session context
│  └─ types.ts
└─ supabase/
   ├─ schema.sql           # tables + RLS + triggers
   └─ seed.sql             # sample jobs / cost codes
```

## Suggested roadmap

1. Admin screens (or a small web app) to CRUD jobs and cost codes
2. GPS capture on clock-in + jobsite geofencing
3. Foreman batch clock-in for a crew
4. CSV / QuickBooks / certified-payroll export from the admin side
5. Offline queue so clock-in works with no signal on site
