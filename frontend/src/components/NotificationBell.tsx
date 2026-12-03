import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '../lib/api';
import { errorMessage, formatDateTime } from '../lib/format';
import type { Notification } from '../types';

const REFRESH_MS = 60_000;

/** In-app notifications (booking status changes). Only rendered for signed-in users. */
export function NotificationBell() {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<Notification[]>([]);
  const [unread, setUnread] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const container = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);

  const load = useCallback(async () => {
    try {
      const result = await api.notifications();
      setItems(result.data);
      setUnread(result.unread);
      setError('');
    } catch (e) {
      setError(errorMessage(e, 'Could not load notifications'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    const timer = window.setInterval(load, REFRESH_MS);
    return () => window.clearInterval(timer);
  }, [load]);

  useEffect(() => {
    if (!open) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setOpen(false);
        button.current?.focus();
      }
    }
    function onClick(event: MouseEvent) {
      if (!container.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onClick);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onClick);
    };
  }, [open]);

  async function markRead(item: Notification) {
    if (item.read) return;
    try {
      await api.markNotificationRead(item.id);
      setItems((list) => list.map((n) => (n.id === item.id ? { ...n, read: true } : n)));
      setUnread((count) => Math.max(count - 1, 0));
    } catch (e) {
      setError(errorMessage(e, 'Could not update notification'));
    }
  }

  async function markAllRead() {
    try {
      await api.markAllNotificationsRead();
      setItems((list) => list.map((n) => ({ ...n, read: true })));
      setUnread(0);
    } catch (e) {
      setError(errorMessage(e, 'Could not update notifications'));
    }
  }

  return (
    <div ref={container} className="relative">
      <button
        ref={button}
        type="button"
        onClick={() => {
          setOpen(!open);
          if (!open) load();
        }}
        aria-expanded={open}
        aria-controls="notification-panel"
        aria-label={unread > 0 ? `Notifications, ${unread} unread` : 'Notifications'}
        className="relative rounded-lg border px-3 py-2 hover:bg-slate-100"
      >
        <span aria-hidden="true">🔔</span>
        {unread > 0 && (
          <span
            aria-hidden="true"
            className="absolute -right-2 -top-2 min-w-5 rounded-full bg-red-700 px-1.5 text-center text-xs font-bold leading-5 text-white"
          >
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>

      {open && (
        <div
          id="notification-panel"
          role="region"
          aria-label="Notifications"
          className="absolute right-0 z-20 mt-2 w-80 max-w-[90vw] rounded-xl border bg-white text-left shadow-lg"
        >
          <div className="flex items-center justify-between border-b p-3">
            <h2 className="font-semibold">Notifications</h2>
            {unread > 0 && (
              <button type="button" onClick={markAllRead} className="text-sm font-semibold text-emerald-800 underline">
                Mark all read
              </button>
            )}
          </div>

          {loading && <p className="p-4 text-sm text-slate-600">Loading…</p>}
          {error && (
            <p role="alert" className="p-4 text-sm text-red-700">
              {error}
            </p>
          )}
          {!loading && !error && items.length === 0 && (
            <p className="p-4 text-sm text-slate-600">No notifications yet. You will hear here when staff review a booking.</p>
          )}

          {items.length > 0 && (
            <ul className="max-h-80 divide-y overflow-y-auto">
              {items.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => markRead(item)}
                    className={`block w-full p-3 text-left text-sm hover:bg-slate-50 ${item.read ? 'text-slate-600' : 'font-semibold text-slate-900'}`}
                  >
                    {!item.read && <span className="sr-only">Unread: </span>}
                    {item.message}
                    <span className="mt-1 block text-xs font-normal text-slate-500">{formatDateTime(item.created_at)}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
