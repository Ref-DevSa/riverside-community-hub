# Riverside Community Hub API Reference

Base URL: `/api`

## Public routes

### GET `/health`
Returns API health.

### GET `/resources`
Returns active resources. Staff and admins can pass `?all=true` to include inactive ones (`403` for anyone else).

### GET `/resources/:id`
Returns one active resource, or `404`.

### GET `/resources/:id/availability?from=&to=`
Returns busy slots (`start_time`, `end_time`, `status`) for pending/approved bookings. Never includes who booked.
`from` defaults to now, `to` to 14 days later; the range can be at most 62 days.

### GET `/programmes`
Returns active community programmes (`id`, `title`, `description`, `schedule`, `active`) for the landing page. Admins can pass `?all=true` to include hidden ones.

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
Returns the current member profile, including membership fields:
```json
{ "data": { "full_name": "Lerato Dlamini", "phone": "071 234 5678", "membership_tier": "free", "joined_at": "...", "membership_expires_at": "2027-12-03T...", "membership_status": "active" } }
```
`membership_status` is computed by the database: `active`, `expiring_soon` (expires within 30 days) or `expired`.

### PATCH `/profile/me`
Updates the caller's name and phone. Role, tier, expiry and email can only be changed by an admin.
```json
{ "fullName": "Lerato Dlamini", "phone": "071 234 5678" }
```
`phone` is optional; send `null` or `""` to clear it.

### GET `/bookings?page=1&limit=10&mine=true&status=pending`
Members receive only their own bookings. Staff/admin can see all bookings.
`mine=true` limits the list to the caller's own bookings (used by the member dashboard for staff too).
`status` filters by `pending`, `approved`, `rejected` or `cancelled`; the pending list is sorted oldest first.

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

Members whose membership has expired cannot request bookings: the database refuses the request and the API returns `403` with `{ "error": "Your membership has expired. Please renew it at the front desk before booking." }`. Their existing bookings are kept, and they can book again once an admin renews the membership. Staff and admin accounts are not affected.

### PATCH `/bookings/:id/cancel`
Cancels one of the caller's own upcoming `pending` or `approved` bookings. Returns `404` for someone else's booking and `403` for a past one. Cancelling an already-cancelled booking is a no-op.

### GET `/notifications`
Returns the latest 20 notifications and the total unread count:
```json
{ "data": [{ "id": 1, "message": "Your booking for Meeting Room on 08 Dec 2026 09:00 is now approved.", "read": false, "created_at": "..." }], "unread": 1 }
```

### PUT `/profile/me/id-document`
Uploads or replaces the member's own ID document. Send the file itself as the request body, with its type in `Content-Type` (`application/pdf`, `image/jpeg` or `image/png`), up to 5 MB. The file is stored privately in the `member-documents` bucket, in the member's own folder. Returns the updated profile, including `id_document_uploaded_at`.
Errors: `400` for a wrong type or a file whose contents do not match its type, `413` if the file is too large.

### GET `/profile/me/id-document`
Returns a link to the member's own ID document that works for 60 seconds: `{ "data": { "url": "...", "expiresIn": 60 } }`. Returns `404` if no document has been uploaded.

### DELETE `/profile/me/id-document`
Deletes the file and clears it from the profile. Returns the updated profile.

### PATCH `/notifications/:id/read`
Marks one notification as read.

### PATCH `/notifications/read-all`
Marks all of the caller's notifications as read. Returns `{ "data": { "updated": 3 } }`.

## Staff routes

### GET `/members?search=&tier=&status=&role=&page=1&limit=10`
Paginated member directory, newest first. `search` matches name or email. Optional filters: `tier` (`free`, `standard`, `family`), `status` (`active`, `expiring_soon`, `expired`) and `role` (`member`, `staff`, `admin`); an unknown value returns `400`. Each member includes `membership_expires_at` and `membership_status`.

### GET `/members/:id/id-document`
Staff and admins only. Returns a 60-second link to that member's ID document (same shape as above), or `404` if none is on file. The member list includes `id_document_uploaded_at` so staff can see who has one.

### GET `/bookings?status=pending`
For staff, lists every member's bookings. Each booking includes `resources` (`name`, `type`) and `profiles` (`full_name`, `contact_email`) so the queue shows who asked.

### PATCH `/bookings/:id/status`
Request:
```json
{ "status": "approved" }
```

Allowed transitions: `pending` → `approved` / `rejected` / `cancelled`, and `approved` → `cancelled`. Anything else returns `400`.
The member is notified automatically by a database trigger.

### POST `/resources`
Adds a room or equipment.
```json
{ "name": "Craft Room", "type": "room", "capacity": 12, "description": "Arts and crafts" }
```
`type` is `room` or `equipment`; `capacity` is 1 to 1000; `name` 2 to 120 characters. Returns `201` with the new resource.

### PATCH `/resources/:id`
Partial update of `name`, `capacity`, `description` and `active`. Resources are never deleted, because that would remove their booking history: set `"active": false` to take one out of use. It then disappears from the public catalogue and can no longer be booked; existing bookings are kept.

### GET `/dashboard/summary`
Returns `activeMembers` (membership not expired), `expiringSoon`, `pendingBookings`, `bookingsThisMonth`, `bookingsByResource`, `totalDonations` and `donationCount`.
`bookingsByResource` lists every active resource with its pending and approved bookings this month (South African time), most booked first: `[{ "name": "Meeting Room", "count": 14 }, ...]`.
The two donation fields are `null` for staff and filled in for admins.

## Admin routes

### POST `/members/:id/renew`
Manual membership renewal (no payment gateway). Sets the tier and extends the membership from today if it has lapsed, otherwise from its current expiry date. The member gets an in-app notification.
```json
{ "tier": "standard", "months": 12 }
```
`tier` is `free`, `standard` or `family`; `months` is a whole number from 1 to 36. Returns the updated member, `404` for an unknown member.

### PATCH `/members/:id/role`
Gives or removes staff access.
```json
{ "role": "staff" }
```
`role` is `member`, `staff` or `admin`. Admins cannot change their own role (`400`), so there is always at least one admin. Returns the updated member.

### POST `/programmes`
Adds a programme shown on the public site.
```json
{ "title": "Chess Club", "schedule": "Fridays 15:00–17:00", "description": "Weekly chess for all ages" }
```
`title` is 2 to 120 characters, `schedule` up to 120, `description` up to 1000. Returns `201`.

### PATCH `/programmes/:id`
Partial update of `title`, `schedule`, `description` and `active`. Set `"active": false` to hide a programme from the public site.

### PUT `/programmes/:id/image`
Uploads or replaces a programme's image. Send the file itself as the body, with `Content-Type` `image/jpeg`, `image/png` or `image/webp`, up to 2 MB. The image is stored in the public `programme-images` bucket and the old file is removed. Programme responses include `image_url`, which is `null` when there is no image.
Errors: `400` for a wrong type or a file whose contents do not match its type, `413` if the file is too large.

### DELETE `/programmes/:id/image`
Removes the programme's image.

### GET `/donations?page=1&limit=10`
Paginated donation list with campaign title and donor name.

### GET `/donations/export.csv`
Downloads all donations as CSV, named `riverside-donations-YYYY-MM-DD.csv`. The `Content-Disposition` header is exposed to the browser through CORS so the dashboard can keep the file name.
