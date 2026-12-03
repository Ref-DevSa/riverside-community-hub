import type { BookingStatus } from '../types';

// Colour pairs chosen for at least 4.5:1 contrast; the text label carries the meaning.
const styles: Record<BookingStatus, string> = {
  pending: 'bg-amber-100 text-amber-900',
  approved: 'bg-emerald-100 text-emerald-900',
  rejected: 'bg-red-100 text-red-900',
  cancelled: 'bg-slate-200 text-slate-800'
};

export function StatusBadge({ status }: { status: BookingStatus }) {
  return (
    <span className={`inline-block rounded-full px-3 py-1 text-sm font-medium capitalize ${styles[status]}`}>
      {status}
    </span>
  );
}
