// Display helpers. Times are shown in the visitor's local time zone.

const dateTime = new Intl.DateTimeFormat('en-ZA', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit'
});
const time = new Intl.DateTimeFormat('en-ZA', { hour: '2-digit', minute: '2-digit' });
const day = new Intl.DateTimeFormat('en-ZA', { weekday: 'short', day: 'numeric', month: 'short' });

export function formatDateTime(iso: string) {
  return dateTime.format(new Date(iso));
}

export function formatTime(date: Date) {
  return time.format(date);
}

export function formatDay(date: Date) {
  return day.format(date);
}

/** "Mon 8 Dec, 09:00 – 11:00", or both full dates when the range spans days. */
export function formatRange(startIso: string, endIso: string) {
  const start = new Date(startIso);
  const end = new Date(endIso);
  return isSameDay(start, end)
    ? `${formatDateTime(startIso)} – ${formatTime(end)}`
    : `${formatDateTime(startIso)} – ${formatDateTime(endIso)}`;
}

export function isSameDay(a: Date, b: Date) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

/** Local midnight on the Monday of the week containing `date`. */
export function startOfWeek(date: Date) {
  const result = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const offset = (result.getDay() + 6) % 7;
  result.setDate(result.getDate() - offset);
  return result;
}

export function addDays(date: Date, days: number) {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

/** Value for <input type="datetime-local"> in local time, e.g. 2026-12-08T09:00. */
export function toLocalInputValue(date: Date) {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

const longDate = new Intl.DateTimeFormat('en-ZA', { day: 'numeric', month: 'long', year: 'numeric' });

/** "3 December 2027" */
export function formatDate(iso: string) {
  return longDate.format(new Date(iso));
}

export function errorMessage(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback;
}
