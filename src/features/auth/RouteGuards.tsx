import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { PageLoader } from '../../components/layout/GlobalLoader';
import { useAuth } from './AuthContext';

export function RequireAuth({ children }: { children: ReactNode }) {
  const { status } = useAuth();
  const location = useLocation();
  if (status === 'booting') return <PageLoader />;
  if (status === 'signed-out') return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return <>{children}</>;
}

/** Hides a page the user cannot use. A convenience only: the API still refuses the calls. */
export function RequirePermission({ permission, children }: { permission: string; children: ReactNode }) {
  const { can } = useAuth();
  if (!can(permission)) {
    return (
      <div className="card state state-error" role="alert">
        <strong>Access denied</strong>
        <span>You do not have permission to view this page. Ask an administrator if you need access.</span>
      </div>
    );
  }
  return <>{children}</>;
}
