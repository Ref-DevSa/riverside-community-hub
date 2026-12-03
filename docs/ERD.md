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

profiles ---- 0..1 ---- storage: member-documents/<profile id>/id-document.*

programmes (standalone) ---- 0..1 ---- storage: programme-images/<programme id>/*

profiles ---- 1:M ---- donations
                         |
                         | campaign name
                         v
                    campaigns
```

## Table design

`profiles` stores application-level user information and the role used by RLS.

It also stores `membership_tier`, `membership_expires_at` (status is worked out as active, expiring soon or expired), and `id_document_path` / `id_document_uploaded_at` for the private ID upload.

`programmes` stores the public programmes (`title`, `schedule`, `description`, `active`) and an optional `image_path`.

Files live in Supabase Storage, not in tables. A row only stores a file's path, and a check constraint makes sure the path sits in that row's own folder. Storage access is protected by RLS policies on `storage.objects`.

`resources` stores rooms and equipment.

`bookings` connects members to resources and stores the requested time window and approval state.

`donations` stores public donation records and optional donor identity.

`campaigns` stores fundraising goals and progress.

`notifications` stores booking status messages for members.

The booking table uses a PostgreSQL exclusion constraint with `tstzrange` so overlapping pending/approved bookings cannot be inserted for the same resource.
