import { useCallback, useEffect, useState, type KeyboardEvent } from 'react';
import { api } from '../../lib/api';
import { errorMessage, formatDateTime, formatRange } from '../../lib/format';
import { EmptyState, ErrorMessage, Loading } from '../../components/States';
import { Pagination } from '../../components/Pagination';
import { StatusBadge } from '../../components/StatusBadge';
import type { BookingStatus, BookingWithResource, PagedResponse, StaffBookingStatus } from '../../types';
import { Card, Notice, secondaryButton, Table } from '../../components/ui';

const TABS: { status: BookingStatus; label: string }[] = [
  { status: 'pending', label: 'Awaiting approval' },
  { status: 'approved', label: 'Approved' },
  { status: 'rejected', label: 'Rejected' },
  { status: 'cancelled', label: 'Cancelled' }
];
const LIMIT = 10;

export function BookingsAdminPage() {
  const [status, setStatus] = useState<BookingStatus>('pending');
  const [page, setPage] = useState(1);
  const [result, setResult] = useState<PagedResponse<BookingWithResource> | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busyId, setBusyId] = useState<number | null>(null);

  const load = useCallback(async () => {
    setError('');
    try {
      setResult(await api.bookings({ status, page, limit: LIMIT }));
    } catch (e) {
      setError(errorMessage(e, 'Could not load bookings'));
    }
  }, [status, page]);

  useEffect(() => {
    load();
  }, [load]);

  function changeTab(next: BookingStatus) {
    setStatus(next);
    setPage(1);
    setResult(null);
    setNotice('');
  }

  function onTabKey(event: KeyboardEvent<HTMLDivElement>) {
    const index = TABS.findIndex((tab) => tab.status === status);
    const next =
      event.key === 'ArrowRight' ? (index + 1) % TABS.length
      : event.key === 'ArrowLeft' ? (index - 1 + TABS.length) % TABS.length
      : event.key === 'Home' ? 0
      : event.key === 'End' ? TABS.length - 1
      : -1;
    if (next < 0) return;
    event.preventDefault();
    changeTab(TABS[next].status);
    document.getElementById(`tab-${TABS[next].status}`)?.focus();
  }

  async function update(booking: BookingWithResource, next: StaffBookingStatus) {
    const name = booking.profiles?.full_name || 'this member';
    if (next !== 'approved' && !window.confirm(`${next === 'rejected' ? 'Reject' : 'Cancel'} the booking for ${name}?`)) {
      return;
    }
    setBusyId(booking.id);
    setError('');
    try {
      await api.updateBookingStatus(booking.id, next);
      await load();
      setNotice(`Booking for ${name} (${booking.resources?.name}) ${next}. The member has been notified.`);
    } catch (e) {
      setError(errorMessage(e, 'Could not update the booking'));
    } finally {
      setBusyId(null);
    }
  }

  return (
    <Card title="Booking requests">
      {/* ARIA tabs: one tab stop, arrow keys / Home / End move between tabs. */}
      <div role="tablist" aria-label="Booking status" className="flex flex-wrap gap-2" onKeyDown={onTabKey}>
        {TABS.map((tab) => (
          <button
            key={tab.status}
            id={`tab-${tab.status}`}
            type="button"
            role="tab"
            aria-selected={status === tab.status}
            aria-controls="bookings-panel"
            tabIndex={status === tab.status ? 0 : -1}
            onClick={() => changeTab(tab.status)}
            className={`rounded-full px-4 py-1.5 text-sm font-semibold ${
              status === tab.status ? 'bg-brand text-on-brand' : 'border border-line-strong text-ink-muted hover:bg-surface-muted'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div role="tabpanel" id="bookings-panel" aria-labelledby={`tab-${status}`} tabIndex={0} className="mt-4 space-y-4 rounded-2xl">
        <Notice message={notice} />
        {error && <ErrorMessage message={error} onRetry={load} />}
        {!result && !error && <Loading label="Loading bookings…" />}
        {result && result.data.length === 0 && (
          <EmptyState>{status === 'pending' ? 'No bookings are waiting for approval.' : `No ${status} bookings.`}</EmptyState>
        )}
        {result && result.data.length > 0 && (
          <>
            <Table caption={`${status} bookings`} head={['Member', 'Room or equipment', 'When', 'Requested', 'Status', 'Actions']}>
              {result.data.map((booking) => (
                <tr key={booking.id} className="align-top">
                  <td className="py-3 pr-4">
                    <p className="font-semibold">{booking.profiles?.full_name || 'Unknown member'}</p>
                    <p className="text-ink-muted">{booking.profiles?.contact_email}</p>
                  </td>
                  <td className="py-3 pr-4">{booking.resources?.name}</td>
                  <td className="py-3 pr-4">{formatRange(booking.start_time, booking.end_time)}</td>
                  <td className="py-3 pr-4 text-ink-muted">{formatDateTime(booking.created_at)}</td>
                  <td className="py-3 pr-4">
                    <StatusBadge status={booking.status} />
                  </td>
                  <td className="py-3">
                    <div className="flex flex-wrap gap-2">
                      {booking.status === 'pending' && (
                        <>
                          <button
                            type="button"
                            disabled={busyId === booking.id}
                            onClick={() => update(booking, 'approved')}
                            className="rounded-lg bg-success-strong px-3 py-2 text-sm font-semibold text-white hover:brightness-110 dark:text-[#04130a] disabled:opacity-60"
                          >
                            Approve
                          </button>
                          <button type="button" disabled={busyId === booking.id} onClick={() => update(booking, 'rejected')} className={secondaryButton}>
                            Reject
                          </button>
                        </>
                      )}
                      {booking.status === 'approved' && (
                        <button type="button" disabled={busyId === booking.id} onClick={() => update(booking, 'cancelled')} className={secondaryButton}>
                          Cancel
                        </button>
                      )}
                      {(booking.status === 'rejected' || booking.status === 'cancelled') && <span className="text-ink-muted">—</span>}
                    </div>
                  </td>
                </tr>
              ))}
            </Table>
            <Pagination page={page} limit={LIMIT} total={result.total} onPageChange={setPage} label={`${status} bookings pages`} />
          </>
        )}
      </div>
    </Card>
  );
}
