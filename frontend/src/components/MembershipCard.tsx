import { formatDate } from '../lib/format';
import type { Profile } from '../types';
import { MembershipStatusBadge } from './MembershipStatusBadge';

const tierNames = { free: 'Free', standard: 'Standard', family: 'Family' } as const;

/** The member's own membership: tier, status flag, expiry and join date. */
export function MembershipCard({ profile }: { profile: Profile }) {
  const daysLeft = Math.ceil((new Date(profile.membership_expires_at).getTime() - Date.now()) / 86_400_000);

  return (
    <section aria-labelledby="membership-heading" className="rounded-3xl border border-line bg-surface p-6 shadow-card">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="membership-heading" className="font-display text-2xl font-semibold">
          Membership
        </h2>
        <MembershipStatusBadge status={profile.membership_status} />
      </div>

      <dl className="mt-4 grid gap-4 sm:grid-cols-3">
        <div>
          <dt className="text-sm text-ink-muted">Tier</dt>
          <dd className="text-lg font-semibold">{tierNames[profile.membership_tier]}</dd>
        </div>
        <div>
          <dt className="text-sm text-ink-muted">{profile.membership_status === 'expired' ? 'Expired on' : 'Valid until'}</dt>
          <dd className="text-lg font-semibold">{formatDate(profile.membership_expires_at)}</dd>
        </div>
        <div>
          <dt className="text-sm text-ink-muted">Member since</dt>
          <dd className="text-lg font-semibold">{formatDate(profile.joined_at)}</dd>
        </div>
      </dl>

      {profile.membership_status === 'expiring_soon' && (
        <p className="mt-4 rounded-lg bg-warning-soft p-3 text-warning-ink">
          Your membership expires in {daysLeft} {daysLeft === 1 ? 'day' : 'days'}. Ask Riverside staff at the front desk to renew it.
        </p>
      )}
      {profile.membership_status === 'expired' && (
        <p className="mt-4 rounded-lg bg-danger-soft p-3 text-danger-ink">
          Your membership has expired. Ask Riverside staff at the front desk to renew it.
        </p>
      )}
    </section>
  );
}
