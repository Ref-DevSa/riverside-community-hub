import type { MembershipStatus } from '../types';

const labels: Record<MembershipStatus, string> = {
  active: 'Active',
  expiring_soon: 'Expiring soon',
  expired: 'Expired'
};

const styles: Record<MembershipStatus, string> = {
  active: 'bg-success-soft text-success-ink',
  expiring_soon: 'bg-warning-soft text-warning-ink',
  expired: 'bg-danger-soft text-danger-ink'
};

export function MembershipStatusBadge({ status }: { status: MembershipStatus | null }) {
  if (!status) return null;
  return <span className={`inline-block rounded-full px-3 py-1 text-sm font-medium ${styles[status]}`}>{labels[status]}</span>;
}
