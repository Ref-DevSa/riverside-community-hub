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

## UX
- [ ] Loading states.
- [ ] Empty states.
- [ ] Error states.
- [ ] Keyboard navigation.
- [ ] Mobile layout.
- [ ] Labels on form fields.
