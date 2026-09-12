import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api';
import type { Resource } from '../types';

export function FacilitiesPage() {
  const [resources, setResources] = useState<Resource[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api.resources().then(result => setResources(result.data)).catch(e => setError(e.message)).finally(() => setLoading(false));
  }, []);

  if (loading) return <p>Loading facilities...</p>;
  if (error) return <p className="text-red-600">{error}</p>;

  return (
    <div>
      <h1 className="text-3xl font-bold">Facilities & equipment</h1>
      <p className="mt-2 text-slate-600">Browse Riverside resources and request a booking after signing in.</p>
      <div className="mt-7 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {resources.map(resource => (
          <article key={resource.id} className="rounded-xl bg-white p-5 shadow-sm">
            <span className="text-xs font-bold uppercase text-emerald-700">{resource.type}</span>
            <h2 className="mt-2 text-xl font-bold">{resource.name}</h2>
            <p className="mt-2 text-slate-600">{resource.description}</p>
            <p className="mt-4 text-sm">Capacity: {resource.capacity}</p>
            <Link to="/dashboard" className="mt-5 inline-block font-semibold underline">Request a booking</Link>
          </article>
        ))}
      </div>
    </div>
  );
}
