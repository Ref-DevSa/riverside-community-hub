# Riverside Community Hub API Reference

Base URL: `/api`

## Public routes

### GET `/health`
Returns API health.

### GET `/resources`
Returns active resources.

### GET `/resources/:id/availability?from=&to=`
Returns busy slots (`start_time`, `end_time`, `status`) for pending/approved bookings. Never includes who booked.
`from` defaults to now, `to` to 14 days later; the range can be at most 62 days.

### GET `/campaigns`
Returns active donation campaigns.

### POST `/donations`
Creates a donation. Works without login; if a valid `Authorization` header is sent the donation is linked to that member.
The campaign total is updated by the database.

Request:
```json
{
  "amount": 250,
  "campaignId": 1,
  "recurringPledge": false
}
```

`amount` must be between 0.01 and 1,000,000. Returns `201`, or `400` if the campaign is not active.

## Errors

All errors are JSON: `{ "error": "message" }`. Status codes: `400` invalid input, `401` missing/expired session, `403` not allowed, `404` not found, `409` booking conflict, `500` unexpected.

## Authenticated member routes

Send:
`Authorization: Bearer <supabase-access-token>`

### GET `/profile/me`
Returns the current member profile.

### PATCH `/profile/me`
Updates the current member profile.

### GET `/bookings?page=1&limit=10`
Members receive only their own bookings. Staff/admin can see all bookings.

### POST `/bookings`
Request:
```json
{
  "resourceId": 1,
  "startTime": "2026-09-20T09:00:00.000Z",
  "endTime": "2026-09-20T11:00:00.000Z"
}
```

Bookings must start in the future and last at most 24 hours. The database exclusion constraint prevents overlapping pending/approved bookings and returns `409`.

### GET `/notifications`
Returns current-user notifications.

### PATCH `/notifications/:id/read`
Marks a notification as read.

## Staff routes

### GET `/members?search=&page=1&limit=10`
Paginated member directory. `search` matches name or email.

### PATCH `/bookings/:id/status`
Request:
```json
{ "status": "approved" }
```

Allowed transitions: `pending` → `approved` / `rejected` / `cancelled`, and `approved` → `cancelled`. Anything else returns `400`.
The member is notified automatically by a database trigger.

### GET `/dashboard/summary`
Returns `activeMembers`, `pendingBookings`, `bookingsThisMonth`, `totalDonations` and `donationCount`.
The two donation fields are `null` for staff and filled in for admins.

## Admin routes

### GET `/donations?page=1&limit=10`
Paginated donation list with campaign title and donor name.

### GET `/donations/export.csv`
Downloads all donations as CSV.
