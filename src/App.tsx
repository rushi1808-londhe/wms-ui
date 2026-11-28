import { lazy, Suspense, type ReactNode } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ToastProvider } from './components/common/Toast';
import { AppShell } from './components/layout/AppShell';
import { PageLoader } from './components/layout/GlobalLoader';
import { AccountPage } from './features/account/AccountPage';
import { AuthProvider } from './features/auth/AuthContext';
import { LoginPage } from './features/auth/LoginPage';
import { RequireAuth, RequirePermission } from './features/auth/RouteGuards';
import { UamLayout } from './features/uam/UamLayout';

const UsersPage = lazy(() => import('./features/users/UsersPage').then((m) => ({ default: m.UsersPage })));
const UserDetailPage = lazy(() => import('./features/users/UserDetailPage').then((m) => ({ default: m.UserDetailPage })));
const RolesPage = lazy(() => import('./features/roles/RolesPage').then((m) => ({ default: m.RolesPage })));
const RoleDetailPage = lazy(() => import('./features/roles/RoleDetailPage').then((m) => ({ default: m.RoleDetailPage })));
const ModulesPage = lazy(() => import('./features/modules/ModulesPage').then((m) => ({ default: m.ModulesPage })));
const PermissionsPage = lazy(() => import('./features/permissions/PermissionsPage').then((m) => ({ default: m.PermissionsPage })));
const MapPage = lazy(() => import('./features/warehouse/MapPage').then((m) => ({ default: m.MapPage })));
const ShuttlePage = lazy(() => import('./features/shuttle/ShuttlePage').then((m) => ({ default: m.ShuttlePage })));
const DashboardPage = lazy(() => import('./features/dashboard/DashboardPage').then((m) => ({ default: m.DashboardPage })));

const guarded = (permission: string, page: ReactNode) => (
  <RequirePermission permission={permission}>
    <Suspense fallback={<PageLoader />}>{page}</Suspense>
  </RequirePermission>
);

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route element={<RequireAuth><AppShell /></RequireAuth>}>
              <Route index element={guarded('warehouse.view', <MapPage />)} />
              <Route path="shuttle" element={guarded('shuttle.view', <ShuttlePage />)} />
              <Route path="dashboard" element={guarded('dashboard.view', <DashboardPage />)} />
              <Route path="account" element={<AccountPage />} />
              <Route path="uam" element={<UamLayout />}>
                <Route path="users" element={guarded('users.view', <UsersPage />)} />
                <Route path="users/:id" element={guarded('users.view', <UserDetailPage />)} />
                <Route path="roles" element={guarded('roles.view', <RolesPage />)} />
                <Route path="roles/:id" element={guarded('roles.view', <RoleDetailPage />)} />
                <Route path="modules" element={guarded('modules.view', <ModulesPage />)} />
                <Route path="permissions" element={guarded('permissions.view', <PermissionsPage />)} />
              </Route>
              {/* old addresses before UAM was one module */}
              {['users', 'roles', 'modules', 'permissions'].map((p) => (
                <Route key={p} path={`${p}/*`} element={<Navigate to={`/uam/${p}`} replace />} />
              ))}
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
