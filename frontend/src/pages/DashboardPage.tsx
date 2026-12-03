import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api';
import { errorMessage, formatRange } from '../lib/format';
import { AvailabilityWeek } from '../components/AvailabilityWeek';
import { BookingForm } from '../components/BookingForm';
import { ExpiredNotice } from '../components/ExpiredNotice';
import { usePageTitle } from '../hooks/usePageTitle';
import { MembershipCard } from '../components/MembershipCard';
import { IdDocumentCard } from '../components/IdDocumentCard';
import { ProfileForm } from '../components/ProfileForm';
import { Pagination } from '../components/Pagination';
import { StatusBadge } from '../components/StatusBadge';
import { ErrorMessage, Loading } from '../components/States';
import type { BookingWithResource, Profile, Resource } from '../types';
import { PageHeader, primaryButton } from '../components/ui';

const PAGE_SIZE = 10;

function canCancel(booking: BookingWithResource) {
  return (booking.status === 'pending' || booking.status === 'approved') && new Date(booking.start_time) > new Date();
}

export function DashboardPage() {
  // Set straight away: the PageHeader only renders once the profile has loaded.
  usePageTitle('Member dashboard');
  const [profile, setProfile] = useState<Profile | null>(null);
  const [resources, setResources] = useState<Resource[]>([]);
  const [pageError, setPageError] = useState('');
  const [loadingPage, setLoadingPage] = useState(true);

  const [selectedResource, setSelectedResource] = useState<number | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const [bookings, setBookings] = useState<BookingWithResource[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [loadingBookings, setLoadingBookings] = useState(true);
  const [bookingsError, setBookingsError] = useState('');
  const [cancelling, setCancelling] = useState<number | null>(null);
  const [notice, setNotice] = useState('');

  const loadPage = useCallback(async () => {
    setLoadingPage(true);
    setPageError('');
    try {
      const [p, r] = await Promise.all([api.profile(), api.resources()]);
      setProfile(p.data);
      setResources(r.data);
    } catch (e) {
      setPageError(errorMessage(e, 'Could not load your dashboard'));
    } finally {
      setLoadingPage(false);
    }
  }, []);

  const loadBookings = useCallback(async () => {
    setLoadingBookings(true);
    setBookingsError('');
    try {
      const result = await api.bookings({ page, limit: PAGE_SIZE, mine: true });
      setBookings(result.data);
      setTotal(result.total);
    } catch (e) {
      setBookingsError(errorMessage(e, 'Could not load your bookings'));
    } finally {
      setLoadingBookings(false);
    }
  }, [page]);

  useEffect(() => {
    loadPage();
  }, [loadPage]);

  useEffect(() => {
    loadBookings();
  }, [loadBookings, refreshKey]);

  async function cancel(booking: BookingWithResource) {
    const name = booking.resources?.name ?? 'this booking';
    if (!window.confirm(`Cancel your booking for ${name} on ${formatRange(booking.start_time, booking.end_time)}?`)) return;

    setCancelling(booking.id);
    setNotice('');
    try {
      await api.cancelBooking(booking.id);
      setNotice(`Booking for ${name} cancelled.`);
      setRefreshKey((k) => k + 1);
    } catch (e) {
      setBookingsError(errorMessage(e, 'Could not cancel the booking'));
    } finally {
      setCancelling(null);
    }
  }

  if (loadingPage) return <Loading label="Loading your dashboard…" />;
  if (pageError || !profile) return <ErrorMessage message={pageError || 'Could not load your dashboard'} onRetry={loadPage} />;

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Your hub"
        title="Member dashboard"
        actions={
          (profile.role === 'staff' || profile.role === 'admin') && (
            <Link to="/admin" className={primaryButton}>
              Open hub management
            </Link>
          )
        }
      >
        <p>Welcome, {profile.full_name || 'member'}.</p>
      </PageHeader>

      <MembershipCard profile={profile} />

      <section aria-labelledby="book-heading" className="rounded-3xl border border-line bg-surface p-6 shadow-card">
        <h2 id="book-heading" className="font-display text-2xl font-semibold">
          Request a booking
        </h2>
        <div className="mt-4">
          {profile.role === 'member' && profile.membership_status === 'expired' ? (
            <ExpiredNotice />
          ) : (
            <BookingForm
              resources={resources}
              resourceId={selectedResource}
              onResourceChange={setSelectedResource}
              onBooked={() => {
                setPage(1);
                setRefreshKey((k) => k + 1);
              }}
            />
          )}
        </div>
      </section>

      {selectedResource && <AvailabilityWeek resourceId={selectedResource} refreshKey={refreshKey} />}

      <section aria-labelledby="my-bookings-heading">
        <h2 id="my-bookings-heading" className="font-display text-2xl font-semibold">
          My bookings
        </h2>
        <div aria-live="polite">{notice && <p className="mt-2 text-success-ink">{notice}</p>}</div>

        <div className="mt-4 overflow-hidden rounded-3xl border border-line bg-surface shadow-card">
          {loadingBookings && (
            <div className="px-6">
              <Loading label="Loading your bookings…" />
            </div>
          )}
          {bookingsError && !loadingBookings && (
            <div className="p-4">
              <ErrorMessage message={bookingsError} onRetry={loadBookings} />
            </div>
          )}
          {!loadingBookings && !bookingsError && bookings.length === 0 && (
            <p className="px-6 py-8 text-center text-ink-muted">No bookings yet. Choose a resource above to make your first request.</p>
          )}

          {!loadingBookings && bookings.length > 0 && (
            <ul className="divide-y">
              {bookings.map((b) => (
                <li key={b.id} className="flex flex-wrap items-center justify-between gap-3 p-5">
                  <div>
                    <p className="font-semibold">{b.resources?.name ?? `Resource #${b.resource_id}`}</p>
                    <p className="text-sm text-ink-muted">{formatRange(b.start_time, b.end_time)}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <StatusBadge status={b.status} />
                    {canCancel(b) && (
                      <button
                        type="button"
                        onClick={() => cancel(b)}
                        disabled={cancelling === b.id}
                        className="rounded-lg border px-3 py-1 text-sm font-semibold hover:bg-surface-muted disabled:opacity-60"
                      >
                        {cancelling === b.id ? 'Cancelling…' : 'Cancel'}
                      </button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
          <Pagination page={page} limit={PAGE_SIZE} total={total} onPageChange={setPage} label="My bookings pages" />
        </div>
      </section>

      <IdDocumentCard profile={profile} onChange={setProfile} />

      <ProfileForm profile={profile} onSaved={setProfile} />
    </div>
  );
}
