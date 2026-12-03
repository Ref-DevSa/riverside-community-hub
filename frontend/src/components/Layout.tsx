import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useSession } from '../hooks/useSession';
import { useProfile } from '../hooks/useProfile';
import { LogoMark } from './Logo';
import { NotificationBell } from './NotificationBell';
import { ThemeToggle } from './ThemeToggle';
import { primaryButton } from './ui';

const navClass = ({ isActive }: { isActive: boolean }) =>
  `rounded-full px-3.5 py-2 text-sm font-semibold transition-colors ${
    isActive ? 'bg-brand-soft text-brand-ink' : 'text-ink-muted hover:bg-surface-muted hover:text-ink'
  }`;

export function Layout() {
  const { session, loading } = useSession();
  const profile = useProfile(session);
  const isStaff = profile?.role === 'staff' || profile?.role === 'admin';
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();

  const mainRef = useRef<HTMLElement>(null);
  const firstRender = useRef(true);

  // On every navigation: close the menu, start at the top, and move focus to the
  // new page so screen readers announce it (not on the first page load).
  useEffect(() => {
    setMenuOpen(false);
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    window.scrollTo(0, 0);
    mainRef.current?.focus({ preventScroll: true });
  }, [location.pathname]);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && setMenuOpen(false);
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [menuOpen]);

  async function signOut() {
    await supabase.auth.signOut();
    window.location.href = '/';
  }

  const links = (
    <>
      <NavLink to="/facilities" className={navClass}>
        Facilities
      </NavLink>
      <NavLink to="/donate" className={navClass}>
        Donate
      </NavLink>
      {session && (
        <NavLink to="/dashboard" className={navClass}>
          Dashboard
        </NavLink>
      )}
      {isStaff && (
        <NavLink to="/admin" className={navClass}>
          Manage
        </NavLink>
      )}
    </>
  );

  const account = loading ? null : session ? (
    <button type="button" onClick={signOut} className="rounded-full px-3.5 py-2 text-sm font-semibold text-ink-muted hover:bg-surface-muted hover:text-ink">
      Sign out
    </button>
  ) : (
    <>
      <NavLink to="/login" className={navClass}>
        Log in
      </NavLink>
      <Link to="/signup" className={`${primaryButton} px-4 py-2 text-sm`}>
        Become a member
      </Link>
    </>
  );

  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-surface focus:px-4 focus:py-2 focus:shadow-lift">
        Skip to content
      </a>
      <header className="sticky top-0 z-30 border-b border-line bg-canvas/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
          <Link to="/" className="flex items-center gap-2.5 rounded-xl">
            <LogoMark />
            <span className="font-display text-xl font-semibold leading-none text-ink">
              Riverside<span className="block text-xs font-sans font-medium tracking-[0.18em] text-ink-muted uppercase">Community Hub</span>
            </span>
          </Link>

          <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
            {links}
          </nav>

          <div className="flex items-center gap-2">
            {session && <NotificationBell />}
            <ThemeToggle />
            <div className="hidden items-center gap-1 md:flex">{account}</div>
            <button
              type="button"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-line text-ink md:hidden"
              aria-expanded={menuOpen}
              aria-controls="mobile-menu"
              aria-label="Menu"
              onClick={() => setMenuOpen((open) => !open)}
            >
              <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                {menuOpen ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
              </svg>
            </button>
          </div>
        </div>

        {menuOpen && (
          <nav
            id="mobile-menu"
            aria-label="Main"
            className="animate-pop border-t border-line px-4 pb-4 pt-2 md:hidden"
            // Close as soon as a link is chosen, so the next page never shows the open menu.
            onClick={(event) => (event.target as HTMLElement).closest('a') && setMenuOpen(false)}
          >
            <div className="flex flex-col gap-1">{links}</div>
            <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-line pt-3">{account}</div>
          </nav>
        )}
      </header>

      <main id="main" ref={mainRef} tabIndex={-1} className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 focus:outline-none">
        <Outlet />
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-8 text-sm text-ink-muted">
          <div className="flex items-center gap-2.5">
            <LogoMark className="h-7 w-7" />
            <p>Riverside Community Hub · run by and for the Riverside community.</p>
          </div>
          <nav aria-label="Footer" className="flex gap-4">
            <Link to="/facilities" className="hover:text-ink">Facilities</Link>
            <Link to="/donate" className="hover:text-ink">Donate</Link>
            <Link to="/signup" className="hover:text-ink">Membership</Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
