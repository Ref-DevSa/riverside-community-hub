/** Shown instead of the booking form when a member's membership has expired. */
export function ExpiredNotice() {
  return (
    <div role="status" className="rounded-2xl border border-danger-line bg-danger-soft p-4 text-danger-ink">
      <p className="font-semibold">Your membership has expired, so you cannot request new bookings.</p>
      <p className="mt-1">Please renew it at the Riverside front desk. Your existing bookings are not affected.</p>
    </div>
  );
}
