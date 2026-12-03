import type { MembershipStatus } from '../types';

const labels: Record<MembershipStatus, string> = {
  active: 'Active',
  expiring_soon: 'Expiring soon',
  expired: 'Expired'
};

const styles: Record<MembershipStatus, string> = {
  active: 'bg-emerald-100 text-emerald-900',
  expiring_soon: 'bg-amber-100 text-amber-900',
  expired: 'bg-red-100 text-red-900'
};

export function MembershipStatusBadge({ status }: { status: MembershipStatus | null }) {
  if (!status) return null;
  return <span className={`inline-block rounded-full px-3 py-1 text-sm font-medium ${styles[status]}`}>{labels[status]}</span>;
}
