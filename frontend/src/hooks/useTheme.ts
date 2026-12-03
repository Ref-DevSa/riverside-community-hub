import { useCallback, useEffect, useState } from 'react';

export type Theme = 'light' | 'midnight';
const KEY = 'riverside-theme';

function current(): Theme {
  return document.documentElement.classList.contains('dark') ? 'midnight' : 'light';
}

/**
 * Light "warm community" or "midnight" theme. Follows the device setting until
 * the visitor picks one; the choice is then remembered on this device.
 */
export function useTheme() {
  const [theme, setThemeState] = useState<Theme>(current);

  const apply = useCallback((next: Theme) => {
    document.documentElement.classList.toggle('dark', next === 'midnight');
    setThemeState(next);
  }, []);

  useEffect(() => {
    const media = matchMedia('(prefers-color-scheme: dark)');
    const follow = (event: MediaQueryListEvent) => {
      if (!localStorage.getItem(KEY)) apply(event.matches ? 'midnight' : 'light');
    };
    media.addEventListener('change', follow);
    return () => media.removeEventListener('change', follow);
  }, [apply]);

  const setTheme = useCallback(
    (next: Theme) => {
      try {
        localStorage.setItem(KEY, next);
      } catch {
        // Private mode: still switch for this visit.
      }
      apply(next);
    },
    [apply]
  );

  return { theme, setTheme };
}
