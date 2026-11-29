import { useState } from 'react';
import { Link } from 'react-router-dom';
import { DataState } from '../../components/common/DataState';
import { PageHeader } from '../../components/common/PageHeader';
import { Pagination } from '../../components/common/Pagination';
import { SimpleFormDrawer, UPPER_CODE, UPPER_CODE_HINT } from '../../components/common/SimpleFormDrawer';
import { StatusChip, TypeChip } from '../../components/common/StatusChip';
import { useAsync } from '../../hooks/useAsync';
import { useConfirmAction } from '../../hooks/useConfirmAction';
import { useDebounced } from '../../hooks/useDebounced';
import type { Role } from '../../types/api';
import { useAuth } from '../auth/AuthContext';
import { createRole, listRoles, setRoleActive, updateRole } from './rolesApi';

const PAGE_SIZE = 20;

export function roleToggleAction(role: Role, after: () => void) {
  return {
    title: role.is_active ? `Deactivate ${role.name}?` : `Activate ${role.name}?`,
    message: role.is_active
      ? `The ${role.user_count} user(s) holding this role lose its permissions immediately.`
      : 'Users holding this role get its permissions again.',
    confirmLabel: role.is_active ? 'Deactivate' : 'Activate',
    danger: role.is_active,
    success: role.is_active ? 'Role deactivated.' : 'Role activated.',
    run: () => setRoleActive(role.id, !role.is_active).then(after),
  };
}

export function RolesPage() {
  const { can } = useAuth();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [type, setType] = useState('');
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<Role | null | undefined>(undefined);
  const term = useDebounced(search);
  const { ask, dialog } = useConfirmAction();

  const roles = useAsync(
    () => listRoles({ page, page_size: PAGE_SIZE, search: term, is_active: status === '' ? null : status === 'true', is_system: type === '' ? null : type === 'system' }),
    [page, term, status, type],
  );
  const rows = roles.data?.results ?? [];
  const filter = (setter: (v: string) => void) => (v: string) => { setter(v); setPage(1); };

  return (
    <>
      <PageHeader level={2} title="Roles" subtitle="Roles bundle permissions. Users get access only through their roles."
        actions={can('roles.create') && <button className="btn btn-primary" onClick={() => setEditing(null)}>+ Create role</button>} />
      <section className="card">
        <div className="toolbar" role="search">
          <label className="visually-hidden" htmlFor="role-search">Search roles</label>
          <input id="role-search" type="search" maxLength={100} placeholder="Search name or code" value={search} onChange={(e) => filter(setSearch)(e.target.value)} />
          <label className="visually-hidden" htmlFor="role-status">Status</label>
          <select id="role-status" value={status} onChange={(e) => filter(setStatus)(e.target.value)}>
            <option value="">All statuses</option><option value="true">Active</option><option value="false">Inactive</option>
          </select>
          <label className="visually-hidden" htmlFor="role-type">Type</label>
          <select id="role-type" value={type} onChange={(e) => filter(setType)(e.target.value)}>
            <option value="">System and custom</option><option value="system">System</option><option value="custom">Custom</option>
          </select>
        </div>
        <DataState loading={roles.loading} error={roles.error} onRetry={roles.reload}
          empty={!roles.loading && rows.length === 0 ? true : roles.data ? false : undefined} emptyTitle="No roles found">
          <div className="table-wrap">
            <table>
              <thead><tr><th>Role</th><th>Description</th><th>Users</th><th>Permissions</th><th>Type</th><th>Status</th><th><span className="visually-hidden">Actions</span></th></tr></thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id}>
                    <td><Link to={`/uam/roles/${r.id}`}>{r.name}</Link><span className="sub code">{r.code}</span></td>
                    <td className="muted">{r.description || '—'}</td>
                    <td className="tabular">{r.user_count}</td>
                    <td className="tabular">{r.permission_count}</td>
                    <td><TypeChip system={r.is_system} /></td>
                    <td><StatusChip active={r.is_active} /></td>
                    <td className="row-actions">
                      <Link className="btn btn-sm" to={`/uam/roles/${r.id}`}>{can('roles.assign_permissions') ? 'Permissions' : 'View'}</Link>
                      {can('roles.update') && <button className="btn btn-sm" onClick={() => setEditing(r)}>Edit</button>}
                      {can('roles.deactivate') && !(r.is_system && r.is_active) && (
                        <button className={`btn btn-sm ${r.is_active ? 'btn-danger' : ''}`} onClick={() => ask(roleToggleAction(r, roles.reload))}>
                          {r.is_active ? 'Deactivate' : 'Activate'}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {roles.data && <Pagination page={page} pageSize={PAGE_SIZE} count={roles.data.count} onPage={setPage} />}
        </DataState>
      </section>
      <SimpleFormDrawer open={editing !== undefined} title={editing ? `Edit ${editing.name}` : 'Create role'}
        initial={editing ?? null} codePattern={UPPER_CODE} codeHint={UPPER_CODE_HINT} onClose={() => setEditing(undefined)}
        onSave={(v) => (editing ? updateRole(editing.id, v) : createRole(v))}
        onSaved={() => { setEditing(undefined); roles.reload(); }} />
      {dialog}
    </>
  );
}
