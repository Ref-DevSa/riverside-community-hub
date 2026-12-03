import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { api } from '../lib/api';
import { errorMessage } from '../lib/format';
import { useSession } from '../hooks/useSession';
import { useProfile } from '../hooks/useProfile';
import { usePageTitle } from '../hooks/usePageTitle';
import { ExpiredNotice } from '../components/ExpiredNotice';
import { AvailabilityWeek } from '../components/AvailabilityWeek';
import { BookingForm } from '../components/BookingForm';
import { ErrorMessage, Loading } from '../components/States';
import type { Resource } from '../types';

export function FacilityDetailsPage() {
  const { id } = useParams();
  const resourceId = Number(id);
  const location = useLocation();
  const { session } = useSession();
  const profile = useProfile(session);
  const expired = profile?.role === 'member' && profile.membership_status === 'expired';
  const [resource, setResource] = useState<Resource | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);
  usePageTitle(resource?.name ?? (error === 'Not found' ? 'Facility not found' : 'Facility'));

  const load = useCallback(async () => {
    if (!Number.isInteger(resourceId) || resourceId <= 0) {
      setError('Not found');
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    try {
      setResource((await api.resource(resourceId)).data);
    } catch (e) {
      setError(errorMessage(e, 'Could not load this facility'));
    } finally {
      setLoading(false);
    }
  }, [resourceId]);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) return <Loading label="Loading facility…" />;

  if (error === 'Not found') {
    return (
      <div>
        <h1 className="font-display text-4xl font-semibold tracking-tight">Facility not found</h1>
        <p className="mt-3">
          It may have been removed. <Link to="/facilities" className="font-semibold underline">See all facilities</Link>
        </p>
      </div>
    );
  }
  if (error || !resource) return <ErrorMessage message={error || 'Could not load this facility'} onRetry={load} />;

  return (
    <div className="space-y-7">
      <div>
        <Link to="/facilities" className="text-sm font-semibold underline">
          ← All facilities
        </Link>
        <p className="mt-4 text-xs font-bold uppercase text-success-ink">{resource.type}</p>
        <h1 className="mt-1 font-display text-4xl font-semibold tracking-tight">{resource.name}</h1>
        <p className="mt-2 max-w-2xl text-ink-muted">{resource.description}</p>
        <p className="mt-2 text-sm">
          {resource.type === 'room' ? `Capacity: ${resource.capacity} people` : `Units: ${resource.capacity}`}
        </p>
      </div>

      <AvailabilityWeek resourceId={resource.id} refreshKey={refreshKey} />

      <section aria-labelledby="request-heading" className="rounded-3xl border border-line bg-surface p-6 shadow-card">
        <h2 id="request-heading" className="font-display text-2xl font-semibold">
          Request a booking
        </h2>
        {session ? (
          <div className="mt-4">
            {expired ? <ExpiredNotice /> : <BookingForm resourceId={resource.id} onBooked={() => setRefreshKey((k) => k + 1)} />}
          </div>
        ) : (
          <p className="mt-3">
            <Link to="/login" state={{ from: location.pathname }} className="font-semibold underline">
              Log in
            </Link>{' '}
            or{' '}
            <Link to="/signup" className="font-semibold underline">
              become a member
            </Link>{' '}
            to request this {resource.type}.
          </p>
        )}
      </section>
    </div>
  );
}
