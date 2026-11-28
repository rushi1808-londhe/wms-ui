import { Navigate, NavLink, Outlet, useLocation } from 'react-router-dom';
import { PageHeader } from '../../components/common/PageHeader';
import { useAuth } from '../auth/AuthContext';

/** UAM — one module, four tabs. Tabs appear only with their view permission; the API still checks every call. */
export const UAM_TABS = [
  { to: '/uam/users', label: 'Users', permission: 'users.view' },
  { to: '/uam/roles', label: 'Roles', permission: 'roles.view' },
  { to: '/uam/modules', label: 'Modules', permission: 'modules.view' },
  { to: '/uam/permissions', label: 'Permissions', permission: 'permissions.view' },
];

export function UamLayout() {
  const { can } = useAuth();
  const { pathname } = useLocation();
  const tabs = UAM_TABS.filter((t) => can(t.permission));
  if (tabs.length && (pathname === '/uam' || pathname === '/uam/')) return <Navigate to={tabs[0].to} replace />;

  return (
    <>
      <PageHeader title="User Access Management" subtitle="Users, roles and what each role is allowed to do." />
      <nav className="tabs" aria-label="User Access Management sections">
        {tabs.map((t) => (
          <NavLink key={t.to} to={t.to} className={({ isActive }) => `tab ${isActive ? 'tab-active' : ''}`}>{t.label}</NavLink>
        ))}
      </nav>
      <div className="tab-panel">
        {tabs.length ? <Outlet /> : (
          <div className="card state state-error" role="alert"><strong>Access denied</strong>
            <span>You do not have permission to view User Access Management.</span></div>
        )}
      </div>
    </>
  );
}
