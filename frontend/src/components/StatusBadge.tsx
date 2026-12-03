import type { BookingStatus } from '../types';

// Colour pairs chosen for at least 4.5:1 contrast; the text label carries the meaning.
const styles: Record<BookingStatus, string> = {
  pending: 'bg-warning-soft text-warning-ink',
  approved: 'bg-success-soft text-success-ink',
  rejected: 'bg-danger-soft text-danger-ink',
  cancelled: 'bg-surface-muted text-ink-muted'
};

export function StatusBadge({ status }: { status: BookingStatus }) {
  return (
    <span className={`inline-block rounded-full px-3 py-1 text-sm font-medium capitalize ${styles[status]}`}>
      {status}
    </span>
  );
}
