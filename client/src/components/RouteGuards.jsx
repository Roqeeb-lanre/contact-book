import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

// Pages inside this need a logged-in user; everyone else is sent to /login
export function ProtectedRoute() {
  const { user, checking } = useAuth();
  const location = useLocation();

  if (checking) return <p className="cell-muted center">Loading...</p>;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return <Outlet />;
}

// Login and sign-up pages: logged-in users go straight to their contacts
export function GuestRoute() {
  const { user, checking } = useAuth();
  if (checking) return <p className="cell-muted center">Loading...</p>;
  if (user) return <Navigate to="/contacts" replace />;
  return <Outlet />;
}
