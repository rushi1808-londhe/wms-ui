import { useState } from 'react';
import { Link } from 'react-router-dom';
import { DataState } from '../../components/common/DataState';
import { PageHeader } from '../../components/common/PageHeader';
import { Pagination } from '../../components/common/Pagination';
import { StatusChip } from '../../components/common/StatusChip';
import { useAsync } from '../../hooks/useAsync';
import { useConfirmAction } from '../../hooks/useConfirmAction';
import { useDebounced } from '../../hooks/useDebounced';
import type { User } from '../../types/api';
import { formatDate, fullName } from '../../utils/format';
import { useAuth } from '../auth/AuthContext';
import { listActiveRoles } from '../roles/rolesApi';
import { UserFormDrawer } from './UserFormDrawer';
import { listUsers, setUserActive } from './usersApi';

const PAGE_SIZE = 20;

export function UsersPage() {
  const { can, user: me } = useAuth();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<'' | 'true' | 'false'>('');
  const [roleId, setRoleId] = useState('');
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<User | null | undefined>(undefined); // undefined = closed, null = create
  const term = useDebounced(search);
  const { ask, dialog } = useConfirmAction();

  const users = useAsync(
    () => listUsers({ page, page_size: PAGE_SIZE, search: term, is_active: status === '' ? null : status === 'true', role_id: roleId ? Number(roleId) : null }),
    [page, term, status, roleId],
  );
  const roles = useAsync(() => (can('roles.view') ? listActiveRoles() : Promise.resolve([])), []);
  const filter = <T,>(setter: (v: T) => void) => (v: T) => { setter(v); setPage(1); };

  const toggle = (user: User) => ask({
    title: user.is_active ? `Deactivate ${user.username}?` : `Activate ${user.username}?`,
    message: user.is_active
      ? 'They will be signed out on their next request and lose all access until reactivated.'
      : 'They will be able to sign in again with their existing roles.',
    confirmLabel: user.is_active ? 'Deactivate' : 'Activate',
    danger: user.is_active,
    success: user.is_active ? 'User deactivated.' : 'User activated.',
    run: () => setUserActive(user.id, !user.is_active).then(users.reload),
  });

  const rows = users.data?.results ?? [];
  return (
    <>
      <PageHeader level={2} title="Users" subtitle="People who can sign in, and the roles that give them access."
        actions={can('users.create') && <button className="btn btn-primary" onClick={() => setEditing(null)}>+ Create user</button>} />
      <section className="card">
        <div className="toolbar" role="search">
          <label className="visually-hidden" htmlFor="user-search">Search users</label>
          <input id="user-search" type="search" maxLength={100} placeholder="Search name, username or email" value={search}
            onChange={(e) => filter(setSearch)(e.target.value)} />
          <label className="visually-hidden" htmlFor="user-status">Status</label>
          <select id="user-status" value={status} onChange={(e) => filter(setStatus)(e.target.value as typeof status)}>
            <option value="">All statuses</option><option value="true">Active</option><option value="false">Inactive</option>
          </select>
          {(roles.data?.length ?? 0) > 0 && (
            <>
              <label className="visually-hidden" htmlFor="user-role">Role</label>
              <select id="user-role" value={roleId} onChange={(e) => filter(setRoleId)(e.target.value)}>
                <option value="">All roles</option>
                {roles.data?.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
              </select>
            </>
          )}
        </div>
        <DataState loading={users.loading} error={users.error} empty={!users.loading && rows.length === 0 ? true : users.data ? false : undefined}
          emptyTitle="No users found" emptyText={term || status || roleId ? 'Try a different search or filter.' : undefined}
          onRetry={users.reload}>
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>Name</th><th>Email</th><th>Roles</th><th>Status</th><th>Created</th><th><span className="visually-hidden">Actions</span></th></tr>
              </thead>
              <tbody>
                {rows.map((u) => (
                  <tr key={u.id}>
                    <td><Link to={`/uam/users/${u.id}`}>{fullName(u)}</Link><span className="sub">{u.username}</span></td>
                    <td>{u.email}</td>
                    <td><div className="chips">{u.roles.length ? u.roles.map((r) => (
                      <span key={r.id} className="chip chip-plain" title={r.is_active ? undefined : 'Inactive role'}>
                        {r.name}{r.is_active ? '' : ' (inactive)'}
                      </span>)) : <span className="muted">None</span>}</div></td>
                    <td><StatusChip active={u.is_active} /></td>
                    <td className="tabular">{formatDate(u.created_at)}</td>
                    <td className="row-actions">
                      {can('users.update') && <button className="btn btn-sm" onClick={() => setEditing(u)}>Edit</button>}
                      {can('users.deactivate') && u.id !== me?.id && (
                        <button className={`btn btn-sm ${u.is_active ? 'btn-danger' : ''}`} onClick={() => toggle(u)}>
                          {u.is_active ? 'Deactivate' : 'Activate'}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {users.data && <Pagination page={page} pageSize={PAGE_SIZE} count={users.data.count} onPage={setPage} />}
        </DataState>
      </section>
      <UserFormDrawer open={editing !== undefined} user={editing ?? null} onClose={() => setEditing(undefined)}
        onSaved={() => { setEditing(undefined); users.reload(); }} />
      {dialog}
    </>
  );
}
