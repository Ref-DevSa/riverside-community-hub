import { useCallback, useEffect, useState } from 'react';
import { Link, Outlet } from 'react-router-dom';
import { api } from '../lib/api';
import { errorMessage } from '../lib/format';
import type { AppRole, Profile } from '../types';
import { ErrorMessage, Loading } from './States';

export interface RoleContext {
  profile: Profile;
}

/**
 * Hides staff/admin screens from other roles. This is only for a clear UI: the API
 * and Row Level Security reject the same requests even if this check is bypassed.
 */
export function RequireRole({ roles }: { roles: AppRole[] }) {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setProfile((await api.profile()).data);
    } catch (e) {
      setError(errorMessage(e, 'Could not check your access'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) return <Loading label="Checking your access…" />;
  if (error || !profile) return <ErrorMessage message={error || 'Could not check your access'} onRetry={load} />;

  if (!roles.includes(profile.role)) {
    return (
      <div>
        <h1 className="font-display text-4xl font-semibold tracking-tight">No access</h1>
        <p className="mt-3 text-ink-muted">
          This page is for Riverside {roles.includes('staff') ? 'staff' : 'administrators'} only.{' '}
          <Link to="/dashboard" className="font-semibold underline">
            Go to your dashboard
          </Link>
        </p>
      </div>
    );
  }

  return <Outlet context={{ profile } satisfies RoleContext} />;
}
