# Riverside Community Hub — Client Handover

## Public users

Visitors can:
1. Browse the home page.
2. Browse facilities and equipment.
3. View the current donation drive.
4. Submit a donation.
5. Create a membership account.

## Members

Members:
1. Verify their email.
2. Log in.
3. Open the member dashboard.
4. Select a resource and time.
5. Submit a booking request.
6. Check booking status.
7. Update their profile.

Booking statuses:
- Pending: waiting for staff.
- Approved: booking confirmed.
- Rejected: staff declined the request.
- Cancelled: booking cancelled.

## Staff

Staff can:
1. Log in using their Supabase account.
2. Open the staff/admin dashboard.
3. Review pending bookings.
4. Approve or reject requests.
5. Search the member directory.
6. Review operational summary data.
7. Export donations as CSV.

## Admin

Admin users have staff permissions plus administrative access for future configuration and reporting.

## Membership expiry

The data model stores `joined_at` and membership tier. A production extension can add `expires_at` and a scheduled job for the 30-day expiring-soon flag.

## Donations

The core version records donations and recurring pledge intent. It does not process card payments. A payment gateway can be added as a separate controlled integration.

## Security

- Supabase Auth handles credentials.
- RLS protects database tables.
- Public donation inserts are limited by database policy.
- Staff/admin access is checked server-side.
- Secrets are environment variables.
- No service-role key is exposed in frontend code.
