import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useSession } from '../hooks/useSession';
import { Loading } from './States';

/** Sends signed-out visitors to /login and back here after they sign in. */
export function ProtectedRoute() {
  const { session, loading } = useSession();
  const location = useLocation();

  if (loading) return <Loading label="Checking your session…" />;
  return session ? <Outlet /> : <Navigate to="/login" replace state={{ from: location.pathname }} />;
}
