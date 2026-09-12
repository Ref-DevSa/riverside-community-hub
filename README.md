# Riverside Community Hub

A full-stack TypeScript web platform for Riverside Community Hub, a fictional nonprofit community centre.

## Problem

Riverside currently manages memberships, facility bookings and donation records through paper and WhatsApp. This project brings those workflows into one system.

## Stack

- Frontend: React + TypeScript + React Router + Tailwind CSS
- Backend: Node.js + Express + TypeScript
- Database/Auth/Storage: Supabase (Postgres, Auth, Storage, RLS)
- Deployment: Vercel/Netlify + Render/Railway + Supabase

## Main features

- Email/password authentication
- Member profiles and membership status
- Resource catalogue and availability
- Booking requests with staff approval
- Database-level double-booking protection
- Public donations and campaign progress
- Admin/staff dashboard
- Member search
- Donation CSV export
- In-app notifications
- Supabase Storage helper for future proof/event uploads
- Role enforcement in API and RLS
- Loading, empty and error states

## Project structure

```text
riverside-community-hub/
├── backend/
│   ├── src/
│   │   ├── middleware/
│   │   ├── routes/
│   │   ├── lib/
│   │   └── server.ts
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── lib/
│   │   ├── pages/
│   │   ├── types/
│   │   ├── App.tsx
│   │   └── main.tsx
│   └── package.json
├── supabase/
│   ├── schema.sql
│   └── seed.sql
└── docs/
    ├── API.md
    └── CLIENT-HANDOVER.md
```

## Setup

### 1. Create Supabase project

Create a Supabase project and copy:

- Project URL
- Publishable/anon key
- Database connection is managed by Supabase

Run `supabase/schema.sql` in the Supabase SQL Editor, then run `supabase/seed.sql`.

Create a Storage bucket called `riverside-files`. Keep it private for ID/proof uploads.

### 2. Backend

```powershell
cd backend
npm install
Copy-Item .env.example .env
npm run dev
```

Backend default URL: `http://localhost:4000`

### 3. Frontend

Open another terminal:

```powershell
cd frontend
npm install
Copy-Item .env.example .env
npm run dev
```

Frontend default URL: `http://localhost:5173`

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

Never put a Supabase service-role key in the frontend.

## Demo roles

New signups are members.

To make a user staff/admin for a demo, update the user's profile role in Supabase after signup:

```sql
update public.profiles
set role = 'admin'
where id = 'AUTH_USER_UUID';
```

## API

See `docs/API.md`.

## Client handover

See `docs/CLIENT-HANDOVER.md`.

## Deployment

Deploy the frontend to Netlify/Vercel and the backend to Render/Railway. Add the same environment variables in the deployment dashboards.

## Scope note

Recurring donations are recorded as pledges/intents. No payment gateway is included in the core submission. Payment integration is a stretch goal.
