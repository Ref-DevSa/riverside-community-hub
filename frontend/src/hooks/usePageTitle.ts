import { useEffect } from 'react';

const SITE = 'Riverside Community Hub';

/** Sets the browser tab title, so each page is announced and bookmarked by name. */
export function usePageTitle(title?: string) {
  useEffect(() => {
    document.title = title ? `${title} · ${SITE}` : SITE;
  }, [title]);
}
