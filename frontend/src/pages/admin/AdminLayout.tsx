import { useEffect } from 'react';
import { NavLink, Outlet, useLocation, useOutletContext } from 'react-router-dom';
import type { RoleContext } from '../../components/RequireRole';
import { PageHeader } from '../../components/ui';

const links = [
  { to: '/admin', label: 'Overview', end: true, adminOnly: false },
  { to: '/admin/bookings', label: 'Bookings', end: false, adminOnly: false },
  { to: '/admin/members', label: 'Members', end: false, adminOnly: false },
  { to: '/admin/resources', label: 'Rooms & equipment', end: false, adminOnly: false },
  { to: '/admin/donations', label: 'Donations', end: false, adminOnly: true },
  { to: '/admin/programmes', label: 'Programmes', end: false, adminOnly: true }
];

export function useAdminProfile() {
  return useOutletContext<RoleContext>().profile;
}

/** App shell for staff and admins: section sidebar on desktop, scrollable pills on phones. */
export function AdminLayout() {
  const context = useOutletContext<RoleContext>();
  const isAdmin = context.profile.role === 'admin';
  const { pathname } = useLocation();
  const section = links.find((link) => (link.end ? pathname === link.to : pathname.startsWith(link.to)))?.label;

  // Runs after the PageHeader's own title effect, so the tab names the section.
  useEffect(() => {
    document.title = `${section ?? 'Hub management'} · Hub management · Riverside Community Hub`;
  }, [section]);

  return (
    <div className="space-y-8">
      <PageHeader eyebrow={isAdmin ? 'Admin' : 'Staff'} title="Hub management" />

      <div className="grid gap-8 lg:grid-cols-[220px_minmax(0,1fr)]">
        <nav aria-label="Management sections" className="-mx-4 overflow-x-auto px-4 lg:mx-0 lg:overflow-visible lg:px-0">
          <ul className="flex gap-2 lg:sticky lg:top-24 lg:flex-col lg:gap-1">
            {links
              .filter((link) => isAdmin || !link.adminOnly)
              .map((link) => (
                <li key={link.to} className="shrink-0">
                  <NavLink
                    to={link.to}
                    end={link.end}
                    className={({ isActive }) =>
                      `block whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold transition-colors lg:rounded-xl ${
                        isActive
                          ? 'bg-brand text-on-brand shadow-sm'
                          : 'text-ink-muted hover:bg-surface-muted hover:text-ink'
                      }`
                    }
                  >
                    {link.label}
                  </NavLink>
                </li>
              ))}
          </ul>
        </nav>

        <div className="min-w-0 animate-rise">
          <Outlet context={context} />
        </div>
      </div>
    </div>
  );
}

/** Wraps admin-only sections inside the staff area. The API enforces the same rule. */
export function AdminOnly() {
  const context = useOutletContext<RoleContext>();
  if (context.profile.role !== 'admin') {
    return (
      <p role="alert" className="rounded-2xl border border-line bg-surface p-4 text-ink-muted">
        Only administrators can open this section.
      </p>
    );
  }
  return <Outlet context={context} />;
}
