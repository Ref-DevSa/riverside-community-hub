import { useCallback, useEffect, useState } from 'react';
import { api } from '../lib/api';
import { addDays, errorMessage, formatDay, formatTime, isSameDay, startOfWeek } from '../lib/format';
import type { BusySlot } from '../types';
import { ErrorMessage, Loading } from './States';

interface AvailabilityWeekProps {
  resourceId: number;
  /** Change this value to force a reload, e.g. after a booking is made. */
  refreshKey?: number;
}

/**
 * Week calendar of taken slots for one resource. Shows times and status only;
 * the API never says who made a booking.
 */
export function AvailabilityWeek({ resourceId, refreshKey = 0 }: AvailabilityWeekProps) {
  const thisWeek = startOfWeek(new Date());
  const [weekStart, setWeekStart] = useState(thisWeek);
  const [slots, setSlots] = useState<BusySlot[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const weekEnd = addDays(weekStart, 7);
  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
  const today = new Date();

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await api.availability(resourceId, weekStart.toISOString(), addDays(weekStart, 7).toISOString());
      setSlots(result.data);
    } catch (e) {
      setError(errorMessage(e, 'Could not load availability'));
    } finally {
      setLoading(false);
    }
  }, [resourceId, weekStart]);

  useEffect(() => {
    load();
  }, [load, refreshKey]);

  function slotsFor(day: Date) {
    const dayStart = day.getTime();
    const dayEnd = addDays(day, 1).getTime();
    return slots
      .filter((slot) => new Date(slot.start_time).getTime() < dayEnd && new Date(slot.end_time).getTime() > dayStart)
      .map((slot) => ({
        ...slot,
        // Clip multi-day bookings to the part that falls on this day.
        from: new Date(Math.max(new Date(slot.start_time).getTime(), dayStart)),
        to: new Date(Math.min(new Date(slot.end_time).getTime(), dayEnd))
      }));
  }

  return (
    <section aria-labelledby="availability-heading" className="rounded-2xl bg-white p-6 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="availability-heading" className="text-xl font-bold">
          Availability
        </h2>
        <div className="flex items-center gap-2 text-sm">
          <button
            type="button"
            onClick={() => setWeekStart(addDays(weekStart, -7))}
            disabled={weekStart.getTime() <= thisWeek.getTime()}
            className="rounded-lg border px-3 py-2 font-semibold hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
          >
            ← Previous week
          </button>
          <button
            type="button"
            onClick={() => setWeekStart(addDays(weekStart, 7))}
            className="rounded-lg border px-3 py-2 font-semibold hover:bg-slate-100"
          >
            Next week →
          </button>
        </div>
      </div>
      <p className="mt-2 text-sm text-slate-600" aria-live="polite">
        {formatDay(weekStart)} – {formatDay(addDays(weekEnd, -1))}. Times not listed are free.
      </p>

      {loading && <Loading label="Loading availability…" />}
      {error && !loading && (
        <div className="mt-4">
          <ErrorMessage message={error} onRetry={load} />
        </div>
      )}

      {!loading && !error && (
        <ol className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-7">
          {days.map((day) => {
            const daySlots = slotsFor(day);
            const isToday = isSameDay(day, today);
            return (
              <li
                key={day.toISOString()}
                className={`rounded-xl border p-3 ${isToday ? 'border-emerald-600' : 'border-slate-200'}`}
              >
                <h3 className="text-sm font-semibold">
                  {formatDay(day)}
                  {isToday && <span className="ml-1 text-emerald-800">(today)</span>}
                </h3>
                {daySlots.length === 0 ? (
                  <p className="mt-2 text-sm text-emerald-800">Free all day</p>
                ) : (
                  <ul className="mt-2 space-y-1">
                    {daySlots.map((slot) => (
                      <li
                        key={`${slot.start_time}-${slot.status}`}
                        className={`rounded-md px-2 py-1 text-sm ${
                          slot.status === 'approved' ? 'bg-slate-800 text-white' : 'bg-amber-100 text-amber-900'
                        }`}
                      >
                        {formatTime(slot.from)}–{formatTime(slot.to)}{' '}
                        <span className="font-medium">{slot.status === 'approved' ? 'booked' : 'pending'}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
