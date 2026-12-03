// Shared building blocks so every page uses the same buttons, cards and fields.
import type { ReactNode } from 'react';
import { usePageTitle } from '../hooks/usePageTitle';

export const inputClass =
  'w-full rounded-xl border border-line-strong bg-surface px-3.5 py-2.5 text-ink shadow-xs transition-colors placeholder:text-ink-muted hover:border-ink-muted';
export const primaryButton =
  'inline-flex items-center justify-center gap-2 rounded-full bg-brand px-5 py-2.5 font-semibold text-on-brand shadow-sm transition hover:bg-brand-hover active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60';
export const secondaryButton =
  'inline-flex items-center justify-center gap-2 rounded-full border border-line-strong bg-surface px-4 py-2 text-sm font-semibold text-ink transition hover:bg-surface-muted active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60';
export const linkClass = 'font-semibold text-brand-ink underline decoration-2 underline-offset-4 hover:decoration-sun';

/** Eyebrow + serif title + optional lede, used at the top of each page. */
export function PageHeader({
  eyebrow,
  title,
  children,
  actions
}: {
  eyebrow?: string;
  title: string;
  children?: ReactNode;
  actions?: ReactNode;
}) {
  usePageTitle(title);
  return (
    <header className="flex animate-rise flex-wrap items-end justify-between gap-4">
      <div className="max-w-2xl">
        {eyebrow && <p className="text-sm font-semibold uppercase tracking-[0.14em] text-brand-ink">{eyebrow}</p>}
        <h1 className="mt-1 font-display text-4xl font-semibold tracking-tight text-ink md:text-5xl">{title}</h1>
        {children && <div className="mt-3 text-lg text-ink-muted">{children}</div>}
      </div>
      {actions}
    </header>
  );
}

export function Card({ title, actions, children }: { title: string; actions?: ReactNode; children: ReactNode }) {
  return (
    <section className="rounded-3xl border border-line bg-surface p-6 shadow-card">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-2xl font-semibold">{title}</h2>
        {actions}
      </div>
      <div className="mt-4">{children}</div>
    </section>
  );
}

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="block text-sm font-semibold text-ink">
      {label}
      <span className="mt-1.5 block font-normal">{children}</span>
      {hint && <span className="mt-1 block text-xs font-normal text-ink-muted">{hint}</span>}
    </label>
  );
}

/** Polite status line for successful actions. */
export function Notice({ message }: { message: string }) {
  return (
    <p
      role="status"
      aria-live="polite"
      className={message ? 'animate-pop rounded-2xl bg-success-soft p-3 text-success-ink' : 'sr-only'}
    >
      {message}
    </p>
  );
}

export function ActiveBadge({ active }: { active: boolean }) {
  return (
    <span
      className={`inline-block rounded-full px-3 py-1 text-sm font-medium ${
        active ? 'bg-success-soft text-success-ink' : 'bg-surface-muted text-ink-muted'
      }`}
    >
      {active ? 'Active' : 'Inactive'}
    </span>
  );
}

export function Table({ caption, head, children }: { caption: string; head: string[]; children: ReactNode }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[640px] text-left text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className="border-b border-line text-xs uppercase tracking-wider text-ink-muted">
            {head.map((h) => (
              <th key={h} scope="col" className="py-3 pr-4 font-semibold">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-line">{children}</tbody>
      </table>
    </div>
  );
}
