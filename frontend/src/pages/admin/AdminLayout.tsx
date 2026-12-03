import { NavLink, Outlet, useOutletContext } from 'react-router-dom';
import type { RoleContext } from '../../components/RequireRole';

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

export function AdminLayout() {
  const context = useOutletContext<RoleContext>();
  const isAdmin = context.profile.role === 'admin';

  return (
    <div>
      <p className="text-sm font-semibold uppercase tracking-wide text-slate-600">{isAdmin ? 'Admin' : 'Staff'}</p>
      <h1 className="text-3xl font-bold">Hub management</h1>

      <nav aria-label="Management sections" className="mt-5 flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {links
          .filter((link) => isAdmin || !link.adminOnly)
          .map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.end}
              className={({ isActive }) =>
                `rounded-lg px-3 py-2 text-sm font-semibold ${
                  isActive ? 'bg-slate-900 text-white' : 'text-slate-700 hover:bg-slate-200'
                }`
              }
            >
              {link.label}
            </NavLink>
          ))}
      </nav>

      <div className="mt-6">
        <Outlet context={context} />
      </div>
    </div>
  );
}

/** Wraps admin-only sections inside the staff area. The API enforces the same rule. */
export function AdminOnly() {
  const context = useOutletContext<RoleContext>();
  if (context.profile.role !== 'admin') {
    return (
      <p role="alert" className="rounded-lg border border-slate-200 bg-white p-4 text-slate-700">
        Only administrators can open this section.
      </p>
    );
  }
  return <Outlet context={context} />;
}
