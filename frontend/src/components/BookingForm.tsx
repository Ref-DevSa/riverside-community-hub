import { useId, useState, type FormEvent } from 'react';
import { api } from '../lib/api';
import { errorMessage, toLocalInputValue } from '../lib/format';
import type { Resource } from '../types';

const MAX_BOOKING_HOURS = 24;

interface BookingFormProps {
  /** Resources to choose from. Omit when the resource is fixed (facility page). */
  resources?: Resource[];
  resourceId: number | null;
  onResourceChange?: (id: number | null) => void;
  onBooked: () => void;
}

/** Booking request form. The API and database re-check every rule shown here. */
export function BookingForm({ resources, resourceId, onResourceChange, onBooked }: BookingFormProps) {
  const id = useId();
  const [start, setStart] = useState('');
  const [end, setEnd] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const minStart = toLocalInputValue(new Date(Date.now() + 5 * 60 * 1000));

  function validate(): string | null {
    if (!resourceId) return 'Choose a resource.';
    if (!start || !end) return 'Choose both a start and an end time.';
    const startDate = new Date(start);
    const endDate = new Date(end);
    if (startDate.getTime() <= Date.now()) return 'The booking must start in the future.';
    if (endDate <= startDate) return 'The end time must be after the start time.';
    if (endDate.getTime() - startDate.getTime() > MAX_BOOKING_HOURS * 60 * 60 * 1000) {
      return `Bookings can be at most ${MAX_BOOKING_HOURS} hours long.`;
    }
    return null;
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    setMessage('');
    const problem = validate();
    if (problem) return setError(problem);
    setError('');
    setSubmitting(true);

    try {
      await api.createBooking({
        resourceId: resourceId!,
        startTime: new Date(start).toISOString(),
        endTime: new Date(end).toISOString()
      });
      setMessage('Booking request sent. Staff will approve or reject it, and you will get a notification.');
      setStart('');
      setEnd('');
      onBooked();
    } catch (e) {
      setError(errorMessage(e, 'Booking failed'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate className="grid gap-4 md:grid-cols-3" aria-describedby={`${id}-help`}>
      <p id={`${id}-help`} className="text-sm text-slate-600 md:col-span-3">
        Requests up to {MAX_BOOKING_HOURS} hours long. Check the availability calendar for free times.
      </p>

      {resources && (
        <label className="block md:col-span-3">
          <span className="font-medium">Resource</span>
          <select
            className="mt-1 w-full rounded-lg border p-3"
            value={resourceId ?? ''}
            onChange={(e) => onResourceChange?.(e.target.value ? Number(e.target.value) : null)}
            required
          >
            <option value="">Choose a room or equipment</option>
            {resources.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name} ({r.type})
              </option>
            ))}
          </select>
        </label>
      )}

      <label className="block">
        <span className="font-medium">Start</span>
        <input
          className="mt-1 w-full rounded-lg border p-3"
          type="datetime-local"
          min={minStart}
          value={start}
          onChange={(e) => setStart(e.target.value)}
          required
        />
      </label>
      <label className="block">
        <span className="font-medium">End</span>
        <input
          className="mt-1 w-full rounded-lg border p-3"
          type="datetime-local"
          min={start || minStart}
          value={end}
          onChange={(e) => setEnd(e.target.value)}
          required
        />
      </label>
      <div className="flex items-end">
        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-lg bg-slate-900 px-4 py-3 font-semibold text-white hover:bg-slate-700 disabled:opacity-60"
        >
          {submitting ? 'Sending…' : 'Request booking'}
        </button>
      </div>

      <div className="md:col-span-3" aria-live="polite">
        {message && <p className="text-emerald-800">{message}</p>}
        {error && (
          <p role="alert" className="text-red-700">
            {error}
          </p>
        )}
      </div>
    </form>
  );
}
