import { Link, NavLink, Outlet } from 'react-router-dom';
import { supabase } from '../lib/supabase';

export function Layout() {
  async function signOut() {
    await supabase.auth.signOut();
    window.location.href = '/';
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
          <Link to="/" className="text-xl font-bold text-slate-900">Riverside Hub</Link>
          <nav className="flex items-center gap-4 text-sm">
            <NavLink to="/facilities">Facilities</NavLink>
            <NavLink to="/donate">Donate</NavLink>
            <NavLink to="/dashboard">Dashboard</NavLink>
            <button onClick={signOut} className="rounded-lg border px-3 py-2 hover:bg-slate-100">Sign out</button>
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-8">
        <Outlet />
      </main>
    </div>
  );
}
