import { Navigate } from 'react-router-dom';
import { useAuth } from '../core/hooks/useAuth';
import { getDefaultRouteForRole, LoginPanel } from '../features/auth';

export function LoginPage() {
  const { currentUser } = useAuth();

  if (currentUser) {
    return <Navigate to={getDefaultRouteForRole(currentUser.role)} replace />;
  }

  return <LoginPanel />;
}
