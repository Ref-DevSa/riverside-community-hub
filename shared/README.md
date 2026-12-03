# Shared types

Type-only contract used by both `backend/` and `frontend/`.

| File | What it is |
|---|---|
| `database.types.d.ts` | Generated from the Supabase schema. Do not edit by hand. |
| `api.d.ts` | API contract: entities, request bodies and response envelopes, built from the database types. |
| `generate-db-types.mjs` | Regenerates `database.types.d.ts` from the local database. |

## How it keeps the apps in sync

- The backend's Supabase client is typed with `Database`, so query results have real types.
- Every route declares its response as `ApiResponse<...>` from `api.d.ts`; returning the wrong shape fails `npm run build`.
- The frontend's `src/lib/api.ts` uses the same request and response types.

Because these are `.d.ts` files, they disappear at compile time: neither app bundles code from outside its own folder, and deployments build each app from its own directory as before.

## After changing a migration

```powershell
npx supabase start          # from the repo root
cd backend
npm run db:types            # regenerate database.types.d.ts
npm run typecheck           # checks backend + shared contract
cd ../frontend
npm run typecheck
```
