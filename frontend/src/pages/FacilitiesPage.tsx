import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api';
import { errorMessage } from '../lib/format';
import { EmptyState, ErrorMessage, Loading } from '../components/States';
import type { Resource } from '../types';
import { PageHeader } from '../components/ui';

export function FacilitiesPage() {
  const [resources, setResources] = useState<Resource[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setResources((await api.resources()).data);
    } catch (e) {
      setError(errorMessage(e, 'Could not load facilities'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="space-y-8">
      <PageHeader eyebrow="Book a space" title="Facilities & equipment">
        <p>Check when a room or piece of equipment is free. Members can request a booking, and staff confirm it.</p>
      </PageHeader>

      {loading && <Loading label="Loading facilities…" />}
      {error && !loading && <ErrorMessage message={error} onRetry={load} />}
      {!loading && !error && resources.length === 0 && <EmptyState>No facilities are available to book right now.</EmptyState>}

      {!loading && !error && resources.length > 0 && (
        <ul className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {resources.map((resource, index) => (
            <li key={resource.id} className="animate-rise" style={{ animationDelay: `${index * 50}ms` }}>
              <article className="group flex h-full flex-col rounded-3xl border border-line bg-surface p-6 shadow-card transition hover:-translate-y-1 hover:shadow-lift">
                <div className="flex items-center justify-between gap-3">
                  <span aria-hidden="true" className="flex h-11 w-11 items-center justify-center rounded-2xl bg-brand-soft text-brand-ink">
                    <ResourceIcon type={resource.type} />
                  </span>
                  <span className="rounded-full bg-surface-muted px-3 py-1 text-xs font-semibold uppercase tracking-wider text-ink-muted">
                    {resource.type}
                  </span>
                </div>
                <h2 className="mt-4 font-display text-2xl font-semibold">{resource.name}</h2>
                <p className="mt-2 flex-1 text-ink-muted">{resource.description}</p>
                <p className="mt-4 text-sm font-medium text-ink">
                  {resource.type === 'room' ? `Capacity: ${resource.capacity} people` : `Units: ${resource.capacity}`}
                </p>
                <Link
                  to={`/facilities/${resource.id}`}
                  className="mt-5 inline-flex items-center gap-1 font-semibold text-brand-ink"
                  aria-label={`View availability and book ${resource.name}`}
                >
                  View availability & book
                  <span aria-hidden="true" className="transition-transform group-hover:translate-x-1">→</span>
                </Link>
              </article>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function ResourceIcon({ type }: { type: Resource['type'] }) {
  return type === 'room' ? (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round">
      <path d="M4 20V5a1 1 0 0 1 1-1h9l6 3v13" />
      <path d="M3 20h18M14 4v16M11 12h.01" />
    </svg>
  ) : (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="5" width="18" height="12" rx="2" />
      <path d="M8 21h8M12 17v4" />
    </svg>
  );
}
