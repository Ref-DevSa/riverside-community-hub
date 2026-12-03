# QA Checklist

## Authentication
- [ ] Sign up with valid email/password.
- [ ] Confirm verification email.
- [ ] Login with verified account.
- [ ] Reject invalid password.
- [ ] Sign out.

## Booking
- [ ] Create valid booking.
- [ ] Reject missing resource.
- [ ] Reject end time before start time.
- [ ] Try overlapping booking and confirm conflict response.
- [ ] Confirm member sees only own bookings.
- [ ] Confirm staff can approve/reject.
- [ ] Confirm member receives status notification.

## Donations
- [ ] Submit positive amount.
- [ ] Reject zero/negative amount.
- [ ] Reject missing campaign.
- [ ] Confirm campaign progress displays.
- [ ] Confirm staff can view donations.
- [ ] Confirm CSV export downloads.

## Security
- [ ] No service-role key in frontend.
- [ ] RLS enabled on every table.
- [ ] Member cannot read another member's booking.
- [ ] Member cannot approve bookings.
- [ ] Public cannot update donations.
- [ ] Admin-only actions reject members.

## Storage
- [ ] Admin uploads a programme image (JPG/PNG/WebP, 2 MB max); it shows on the home page.
- [ ] Replacing or removing an image deletes the old file.
- [ ] Staff and members cannot upload programme images.
- [ ] Wrong file types, renamed files and files that are too large are rejected with a clear message.
- [ ] Member uploads, views, replaces and removes their own ID document.
- [ ] Staff can view a member's ID document from Manage → Members; the link expires after 60 seconds.
- [ ] A member cannot read, upload or delete another member's ID document, even through the Storage API directly.
- [ ] Anonymous visitors cannot read ID documents.

## Membership expiry
- [ ] Expired members see a notice and cannot request bookings (the API also refuses with a 403).
- [ ] Admin renewal extends the membership and the member can book again.

## UX
- [ ] Loading states.
- [ ] Empty states.
- [ ] Error states.
- [ ] Keyboard navigation.
- [ ] Mobile layout.
- [ ] Labels on form fields.
