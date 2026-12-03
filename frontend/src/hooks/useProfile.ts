import { useEffect, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { api } from '../lib/api';
import type { Profile } from '../types';

/** The signed-in member's profile, or null when signed out or not loaded yet. */
export function useProfile(session: Session | null) {
  const [profile, setProfile] = useState<Profile | null>(null);
  const userId = session?.user.id;

  useEffect(() => {
    if (!userId) {
      setProfile(null);
      return;
    }
    let active = true;
    api
      .profile()
      .then(({ data }) => active && setProfile(data))
      .catch(() => active && setProfile(null));
    return () => {
      active = false;
    };
  }, [userId]);

  return profile;
}
