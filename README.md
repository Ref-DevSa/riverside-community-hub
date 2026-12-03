# Riverside Community Hub

A full-stack TypeScript web platform for Riverside Community Hub, a fictional nonprofit community centre. It replaces paper forms and WhatsApp threads with one place for memberships, facility bookings, programmes and donations.

## Features

- **Public site**: home page with active programmes (with images), facilities and equipment with availability, the current donation drive and its progress, and a public donation form.
- **Accounts**: email/password sign-up with email verification (Supabase Auth). New sign-ups are members.
- **Members**:
  - Dashboard showing membership tier and expiry date.
  - Booking requests with live weekly availability; members can cancel upcoming bookings.
  - In-app notifications when a booking is approved or rejected.
  - Profile editing and a private ID document upload.
  - Expired members cannot request new bookings until staff renew them.
- **Staff**:
  - Review and approve or reject pending bookings.
  - Member directory with search and filters.
  - Manage rooms and equipment.
  - View members' ID documents.
  - Summary dashboard with a "bookings this month by resource" chart.
- **Admins**: everything staff can do, plus:
  - Renew memberships and change user roles.
  - Manage programmes and their images.
  - View all donations and export them to CSV.
- **Safety**:
  - Postgres Row Level Security on every table and on Storage.
  - Database-level double-booking protection (an exclusion constraint).
  - Role checks in both the API and the database.
  - The service-role key is never used by the app.
- **Design**: a light "warm community" theme and a dark "midnight" theme. The app is keyboard accessible and checked with axe for WCAG issues.

## Stack

| Layer | Technology |
| --- | --- |
| Frontend | React 19, TypeScript, Vite 7, React Router 7, Tailwind CSS 4 |
| Backend | Node.js, Express 5, TypeScript |
| Database, Auth, Storage | Supabase (Postgres, Auth, Storage, RLS) |
| Tests | pgTAP database tests (`supabase test db`), a manual checklist in `docs/TEST-CHECKLIST.md` |
| Deployment | Netlify (frontend), Render (backend), Supabase (hosted) |

## Architecture

```text
Browser (React SPA)
  │  Supabase Auth (sign-up, login, session)
  │  fetch with the user's access token
  ▼
Express API  ──  creates a Supabase client per request using the user's JWT,
  │              so Row Level Security applies to every query and upload
  ▼
Supabase: Postgres (tables, triggers, RLS) + Storage (buckets with RLS)
```

- `shared/api.d.ts` is the API contract, used by both frontend and backend.
- `shared/database.types.d.ts` is generated from the database (`npm run db:types` in `backend/`).
- Business rules live in the database as well as the API, so they cannot be bypassed. Examples: no overlapping bookings, expired members cannot book, and only staff can change booking status.

### Storage

| Bucket | Access | Limits |
| --- | --- | --- |
| `programme-images` | Public read; only admins upload or remove | JPG, PNG or WebP, up to 2 MB |
| `member-documents` | Private. Members manage files in their own folder; staff and admins can view them through 60-second signed links | PDF, JPG or PNG, up to 5 MB |

The API also checks each file's real signature (its first bytes), so a file renamed to look like an image is rejected.

## Project structure

```text
backend/    Express API (src/routes, src/middleware, src/lib)
frontend/   React app (src/pages, src/components, src/hooks, src/lib)
shared/     Types shared by frontend and backend
supabase/   config.toml, migrations/, seed.sql, tests/database (pgTAP)
docs/       API reference, ERD, client handover, user stories, test checklist
```

## Running locally

Requirements: Node.js 20+, and Docker Desktop (for local Supabase).

### 1. Database (local Supabase)

```powershell
npx supabase start          # starts Postgres, Auth, Storage in Docker
npx supabase db reset       # applies supabase/migrations and supabase/seed.sql
npx supabase test db        # runs the pgTAP tests
npx supabase status         # shows the API URL and publishable key
```

To use a hosted Supabase project instead, run `npx supabase link --project-ref <ref>` and then `npx supabase db push`. This applies every migration, including the storage buckets and policies.

### 2. Backend

```powershell
cd backend
npm install
Copy-Item .env.example .env   # then fill in the values
npm run dev                   # http://localhost:4000
```

### 3. Frontend

```powershell
cd frontend
npm install
Copy-Item .env.example .env   # then fill in the values
npm run dev                   # http://localhost:5173
```

### Environment variables

Backend `.env`:

```env
PORT=4000
SUPABASE_URL=https://YOUR_PROJECT.supabase.co
SUPABASE_PUBLISHABLE_KEY=YOUR_PUBLISHABLE_KEY
FRONTEND_URL=http://localhost:5173
```

Frontend `.env`:

```env
VITE_API_URL=http://localhost:4000/api
VITE_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=YOUR_PUBLISHABLE_KEY
```

Only the publishable key is used. Never put a service-role key in either app.

## Demo roles

Everyone who signs up is a member. To make a demo staff or admin account, sign up, then run this in the Supabase SQL editor:

```sql
update public.profiles set role = 'admin' where contact_email = 'you@example.com';
```

After that, admins can change other users' roles from **Manage → Members**.

## Documentation

- [API reference](docs/API.md)
- [Entity relationship diagram](docs/ERD.md)
- [Client handover guide](docs/CLIENT-HANDOVER.md)
- [User stories](docs/USER-STORIES.md) and [test checklist](docs/TEST-CHECKLIST.md)
- [My role on this project](ROLE.md)

## Scope note

Donations and recurring pledges are recorded, but no card payments are processed. A payment gateway was outside the core brief.

## Credits

- The design token layering follows [BoardUI](https://github.com/BoardUI/boardui) (MIT licence). No components were copied.
- Fonts: [Inter](https://rsms.me/inter/) and [Fraunces](https://fonts.google.com/specimen/Fraunces), both under the SIL Open Font Licence, served through Fontsource.
