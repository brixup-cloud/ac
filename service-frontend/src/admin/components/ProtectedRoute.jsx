import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAdminAuth } from '../adminAuthStore';

export function ProtectedRoute() {
  const { isAuthenticated } = useAdminAuth();
  const location = useLocation();

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  }

  return <Outlet />;
}
