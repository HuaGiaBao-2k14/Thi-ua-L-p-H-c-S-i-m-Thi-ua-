import { Navigate } from 'react-router-dom';
import { useAuth } from '../core/hooks/useAuth';
import { getDefaultRouteForRole } from '../features/auth';

export function DashboardPage() {
  const { currentUser } = useAuth();

  if (!currentUser) {
    return <Navigate to="/login" replace />;
  }

  return <Navigate to={getDefaultRouteForRole(currentUser.role)} replace />;
}
