# Riverside Community Hub API Reference

Base URL: `/api`

## Public routes

### GET `/health`
Returns API health.

### GET `/resources`
Returns active resources.

### GET `/resources/:id/availability`
Returns pending/approved bookings for a resource.

### GET `/campaigns`
Returns active donation campaigns.

### POST `/donations`
Creates a public donation record.

Request:
```json
{
  "amount": 250,
  "campaign": "Winter Food Parcels",
  "recurringPledge": false
}
```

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

The database exclusion constraint prevents overlapping pending/approved bookings.

### GET `/notifications`
Returns current-user notifications.

### PATCH `/notifications/:id/read`
Marks a notification as read.

## Staff routes

### GET `/members?search=&page=1&limit=10`
Paginated member directory.

### PATCH `/bookings/:id/status`
Request:
```json
{ "status": "approved" }
```

Allowed statuses: `approved`, `rejected`, `cancelled`.

### GET `/donations?page=1&limit=10`
Paginated donation list.

### GET `/donations/export.csv`
Returns donation records as CSV.

### GET `/dashboard/summary`
Returns active member count, bookings this month and total donations.
