import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import type { UserRole } from '../../types/domain';

interface ProtectedRouteProps {
  allowedRoles?: UserRole[];
  children: ReactNode;
}

export function ProtectedRoute({ allowedRoles, children }: ProtectedRouteProps) {
  const { currentUser } = useAuth();
  const location = useLocation();

  if (!currentUser) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (allowedRoles && allowedRoles.length > 0) {
    const userRole = (currentUser.role || '').toLowerCase().trim();
    const isAllowed = allowedRoles.some((allowed) => {
      const target = allowed.toLowerCase().trim();
      if (target === 'teacher') {
        return (
          userRole === 'teacher' ||
          userRole === 'gvcn' ||
          userRole === 'giaovien' ||
          userRole === 'admin'
        );
      }
      return userRole === target;
    });

    if (!isAllowed) {
      console.warn(
        `[ProtectedRoute] Truy cập bị từ chối: role "${currentUser.role}" không nằm trong danh sách cho phép [${allowedRoles.join(', ')}]. Điều hướng về trang chủ.`,
      );
      const fallbackRoute = userRole === 'student' ? '/my-result' : '/ranking';
      return <Navigate to={fallbackRoute} replace />;
    }
  }

  return <>{children}</>;
}
