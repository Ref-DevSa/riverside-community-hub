# Riverside Community Hub ERD

```text
auth.users
    |
    | 1:1
    v
profiles
    |
    | 1:M
    v
bookings ---- M:1 ---- resources

profiles ---- 1:M ---- notifications

profiles ---- 1:M ---- donations
                         |
                         | campaign name
                         v
                    campaigns
```

## Table design

`profiles` stores application-level user information and the role used by RLS.

`resources` stores rooms and equipment.

`bookings` connects members to resources and stores the requested time window and approval state.

`donations` stores public donation records and optional donor identity.

`campaigns` stores fundraising goals and progress.

`notifications` stores booking status messages for members.

The booking table uses a PostgreSQL exclusion constraint with `tstzrange` so overlapping pending/approved bookings cannot be inserted for the same resource.
