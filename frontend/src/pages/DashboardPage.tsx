import { FormEvent, useEffect, useState } from 'react';
import { api } from '../lib/api';
import type { BookingWithResource, Profile, Resource } from '../types';

export function DashboardPage() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [resources, setResources] = useState<Resource[]>([]);
  const [bookings, setBookings] = useState<BookingWithResource[]>([]);
  const [selectedResource, setSelectedResource] = useState('');
  const [start, setStart] = useState('');
  const [end, setEnd] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  async function load() {
    try {
      const [p, r, b] = await Promise.all([api.profile(), api.resources(), api.bookings()]);
      setProfile(p.data);
      setResources(r.data);
      setBookings(b.data);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load dashboard');
    }
  }

  useEffect(() => { load(); }, []);

  async function create(event: FormEvent) {
    event.preventDefault();
    setMessage('');
    setError('');

    if (!selectedResource || !start || !end) return setError('Choose a resource and both booking times.');

    try {
      await api.createBooking({
        resourceId: Number(selectedResource),
        startTime: new Date(start).toISOString(),
        endTime: new Date(end).toISOString()
      });
      setMessage('Booking request submitted for staff approval.');
      setStart('');
      setEnd('');
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Booking failed');
    }
  }

  if (error && !profile) return <p className="text-red-600">{error}</p>;

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Member dashboard</h1>
          {profile && <p className="mt-2 text-slate-600">Welcome, {profile.full_name}. Membership: {profile.membership_tier}.</p>}
        </div>
      </div>

      <section className="mt-7 rounded-2xl bg-white p-6 shadow-sm">
        <h2 className="text-xl font-bold">Request a booking</h2>
        <form onSubmit={create} className="mt-5 grid gap-4 md:grid-cols-3">
          <select className="rounded-lg border p-3" value={selectedResource} onChange={e => setSelectedResource(e.target.value)}>
            <option value="">Choose resource</option>
            {resources.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
          </select>
          <input className="rounded-lg border p-3" type="datetime-local" value={start} onChange={e => setStart(e.target.value)} />
          <input className="rounded-lg border p-3" type="datetime-local" value={end} onChange={e => setEnd(e.target.value)} />
          <button className="rounded-lg bg-slate-900 px-4 py-3 font-semibold text-white md:col-span-3">Submit booking request</button>
        </form>
        {message && <p className="mt-4 text-emerald-700">{message}</p>}
        {error && <p className="mt-4 text-red-600">{error}</p>}
      </section>

      <section className="mt-7">
        <h2 className="text-xl font-bold">My bookings</h2>
        <div className="mt-4 overflow-hidden rounded-2xl bg-white shadow-sm">
          {bookings.length === 0 ? <p className="p-6 text-slate-500">No bookings yet.</p> : (
            <div className="divide-y">
              {bookings.map(b => (
                <div key={b.id} className="flex flex-wrap justify-between gap-3 p-5">
                  <div>
                    <p className="font-semibold">{b.resources?.name ?? `Resource #${b.resource_id}`}</p>
                    <p className="text-sm text-slate-500">{new Date(b.start_time).toLocaleString()} – {new Date(b.end_time).toLocaleString()}</p>
                  </div>
                  <span className="rounded-full bg-slate-100 px-3 py-1 text-sm">{b.status}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
