import type { ReactNode } from 'react';

/** Skeleton lines with a soft shimmer, plus a screen-reader label. */
export function Loading({ label = 'Loading…' }: { label?: string }) {
  return (
    <div role="status" aria-live="polite" className="space-y-3 py-4">
      <span className="sr-only">{label}</span>
      {[100, 82, 64].map((width) => (
        <div
          key={width}
          aria-hidden="true"
          className="h-4 animate-shimmer rounded-full bg-[linear-gradient(90deg,var(--surface-muted)_25%,var(--line)_50%,var(--surface-muted)_75%)] bg-[length:200%_100%]"
          style={{ width: `${width}%` }}
        />
      ))}
    </div>
  );
}

export function ErrorMessage({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="flex animate-pop flex-wrap items-center gap-3 rounded-2xl border border-danger-line bg-danger-soft p-4 text-danger-ink">
      <p>{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="rounded-full border border-danger-line bg-surface px-3 py-1 text-sm font-semibold hover:bg-danger-soft"
        >
          Try again
        </button>
      )}
    </div>
  );
}

export function EmptyState({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-2xl border border-dashed border-line-strong/60 px-5 py-8 text-center text-ink-muted">{children}</div>
  );
}
