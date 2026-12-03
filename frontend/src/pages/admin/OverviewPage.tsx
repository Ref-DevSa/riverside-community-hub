import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../lib/api';
import { errorMessage } from '../../lib/format';
import { ErrorMessage, Loading } from '../../components/States';
import type { DashboardSummary } from '../../types';
import { BookingsByResourceChart } from './BookingsByResourceChart';

const rand = new Intl.NumberFormat('en-ZA', { style: 'currency', currency: 'ZAR' });

export function OverviewPage() {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setError('');
    try {
      setSummary((await api.dashboard()).data);
    } catch (e) {
      setError(errorMessage(e, 'Could not load the overview'));
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (error) return <ErrorMessage message={error} onRetry={load} />;
  if (!summary) return <Loading label="Loading overview…" />;

  const month = new Intl.DateTimeFormat('en-ZA', { month: 'long', year: 'numeric' }).format(new Date());

  return (
    <div className="space-y-8">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Active members" value={summary.activeMembers} />
        <Stat
          label="Expiring within 30 days"
          value={summary.expiringSoon}
          link={summary.expiringSoon > 0 ? { to: '/admin/members?status=expiring_soon', text: 'See members' } : undefined}
        />
        <Stat
          label="Bookings awaiting approval"
          value={summary.pendingBookings}
          link={summary.pendingBookings > 0 ? { to: '/admin/bookings', text: 'Review queue' } : undefined}
        />
        {summary.totalDonations !== null ? (
          <Stat
            label="Donations received"
            value={rand.format(summary.totalDonations)}
            detail={`${summary.donationCount ?? 0} donation${summary.donationCount === 1 ? '' : 's'}`}
          />
        ) : (
          <Stat label={`Bookings in ${month}`} value={summary.bookingsThisMonth} />
        )}
      </div>

      <BookingsByResourceChart
        title={`Bookings in ${month} by room and equipment`}
        total={summary.bookingsThisMonth}
        rows={summary.bookingsByResource}
      />
    </div>
  );
}

function Stat({
  label,
  value,
  detail,
  link
}: {
  label: string;
  value: string | number;
  detail?: string;
  link?: { to: string; text: string };
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <p className="text-sm text-slate-600">{label}</p>
      <p className="mt-2 text-3xl font-bold tabular-nums text-slate-900">{value}</p>
      {detail && <p className="mt-1 text-sm text-slate-600">{detail}</p>}
      {link && (
        <Link to={link.to} className="mt-2 inline-block text-sm font-semibold text-slate-900 underline">
          {link.text}
        </Link>
      )}
    </div>
  );
}
