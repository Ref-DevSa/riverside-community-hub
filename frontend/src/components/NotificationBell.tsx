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
        className="relative inline-flex h-10 w-10 items-center justify-center rounded-full border border-line text-ink-muted transition-colors hover:bg-surface-muted hover:text-ink"
      >
        <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M6 16V11a6 6 0 1 1 12 0v5l1.5 2h-15z" />
          <path d="M10 20.5a2 2 0 0 0 4 0" />
        </svg>
        {unread > 0 && (
          <span
            aria-hidden="true"
            className="absolute -right-1.5 -top-1.5 min-w-5 animate-pop rounded-full bg-danger-strong px-1.5 text-center text-xs font-bold leading-5 text-white ring-2 ring-canvas dark:text-[#1f0505]"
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
          className="absolute right-0 z-20 mt-2 w-80 max-w-[90vw] origin-top-right animate-pop overflow-hidden rounded-2xl border border-line bg-surface text-left shadow-lift"
        >
          <div className="flex items-center justify-between border-b p-3">
            <h2 className="font-display text-lg font-semibold">Notifications</h2>
            {unread > 0 && (
              <button type="button" onClick={markAllRead} className="text-sm font-semibold text-brand-ink underline underline-offset-4">
                Mark all read
              </button>
            )}
          </div>

          {loading && <p className="p-4 text-sm text-ink-muted">Loading…</p>}
          {error && (
            <p role="alert" className="p-4 text-sm text-danger-ink">
              {error}
            </p>
          )}
          {!loading && !error && items.length === 0 && (
            <p className="p-4 text-sm text-ink-muted">No notifications yet. You will hear here when staff review a booking.</p>
          )}

          {items.length > 0 && (
            <ul className="max-h-80 divide-y overflow-y-auto">
              {items.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => markRead(item)}
                    className={`block w-full p-3 text-left text-sm hover:bg-surface-muted ${item.read ? 'text-ink-muted' : 'font-semibold text-ink'}`}
                  >
                    {!item.read && <span className="sr-only">Unread: </span>}
                    {item.message}
                    <span className="mt-1 block text-xs font-normal text-ink-muted">{formatDateTime(item.created_at)}</span>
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
