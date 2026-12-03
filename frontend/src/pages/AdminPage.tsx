import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import type { BookingWithResource, DashboardSummary, MemberListItem, StaffBookingStatus } from '../types';

export function AdminPage() {
  const [summary, setSummary] = useState<DashboardSummary>({ activeMembers: 0, expiringSoon: 0, pendingBookings: 0, bookingsThisMonth: 0, totalDonations: null, donationCount: null });
  const [bookings, setBookings] = useState<BookingWithResource[]>([]);
  const [members, setMembers] = useState<MemberListItem[]>([]);
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');

  async function load() {
    try {
      const [dashboard, bookingResult, memberResult] = await Promise.all([
        api.dashboard(),
        api.bookings(),
        api.members(search)
      ]);
      setSummary(dashboard.data);
      setBookings(bookingResult.data);
      setMembers(memberResult.data);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load admin dashboard');
    }
  }

  useEffect(() => { load(); }, [search]);

  async function status(id: number, value: StaffBookingStatus) {
    try {
      await api.updateBookingStatus(id, value);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not update booking');
    }
  }

  return (
    <div>
      <h1 className="text-3xl font-bold">Staff & admin dashboard</h1>
      {error && <p className="mt-3 text-red-600">{error}</p>}

      <div className="mt-7 grid gap-4 md:grid-cols-3">
        <Stat label="Active members" value={summary.activeMembers} />
        <Stat label="Bookings this month" value={summary.bookingsThisMonth} />
        <Stat label="Total donations" value={summary.totalDonations === null ? 'Admin only' : `R${summary.totalDonations.toLocaleString()}`} />
      </div>

      <section className="mt-8 rounded-2xl bg-white p-6 shadow-sm">
        <h2 className="text-xl font-bold">Booking queue</h2>
        <div className="mt-4 divide-y">
          {bookings.filter(b => b.status === 'pending').length === 0 && <p className="py-4 text-slate-500">No pending bookings.</p>}
          {bookings.filter(b => b.status === 'pending').map(b => (
            <div key={b.id} className="flex flex-wrap items-center justify-between gap-3 py-4">
              <div>
                <p className="font-semibold">{b.resources?.name}</p>
                <p className="text-sm text-slate-500">{new Date(b.start_time).toLocaleString()}</p>
              </div>
              <div className="flex gap-2">
                <button onClick={() => status(b.id, 'approved')} className="rounded-lg bg-emerald-600 px-3 py-2 text-white">Approve</button>
                <button onClick={() => status(b.id, 'rejected')} className="rounded-lg border px-3 py-2">Reject</button>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-8 rounded-2xl bg-white p-6 shadow-sm">
        <h2 className="text-xl font-bold">Member directory</h2>
        <input className="mt-4 w-full rounded-lg border p-3" placeholder="Search members..." value={search} onChange={e => setSearch(e.target.value)} />
        <div className="mt-4 divide-y">
          {members.map(member => (
            <div key={member.id} className="flex justify-between py-4">
              <div><p className="font-semibold">{member.full_name}</p><p className="text-sm text-slate-500">{member.contact_email}</p></div>
              <span className="text-sm">{member.membership_tier}</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return <div className="rounded-2xl bg-white p-6 shadow-sm"><p className="text-sm text-slate-500">{label}</p><p className="mt-2 text-3xl font-bold">{value}</p></div>;
}
