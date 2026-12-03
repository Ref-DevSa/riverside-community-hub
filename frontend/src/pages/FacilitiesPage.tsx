import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api';
import { errorMessage } from '../lib/format';
import { EmptyState, ErrorMessage, Loading } from '../components/States';
import type { Resource } from '../types';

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
    <div>
      <h1 className="text-3xl font-bold">Facilities & equipment</h1>
      <p className="mt-2 text-slate-600">Check when a room or piece of equipment is free. Members can request a booking.</p>

      {loading && <Loading label="Loading facilities…" />}
      {error && !loading && (
        <div className="mt-6">
          <ErrorMessage message={error} onRetry={load} />
        </div>
      )}
      {!loading && !error && resources.length === 0 && <EmptyState>No facilities are available to book right now.</EmptyState>}

      {!loading && !error && resources.length > 0 && (
        <ul className="mt-7 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {resources.map((resource) => (
            <li key={resource.id}>
              <article className="flex h-full flex-col rounded-xl bg-white p-5 shadow-sm">
                <span className="text-xs font-bold uppercase text-emerald-800">{resource.type}</span>
                <h2 className="mt-2 text-xl font-bold">{resource.name}</h2>
                <p className="mt-2 flex-1 text-slate-600">{resource.description}</p>
                <p className="mt-4 text-sm">
                  {resource.type === 'room' ? `Capacity: ${resource.capacity} people` : `Units: ${resource.capacity}`}
                </p>
                <Link
                  to={`/facilities/${resource.id}`}
                  className="mt-5 inline-block font-semibold text-slate-900 underline"
                  aria-label={`View availability and book ${resource.name}`}
                >
                  View availability & book
                </Link>
              </article>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
