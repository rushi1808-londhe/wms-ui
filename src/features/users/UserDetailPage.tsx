import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { DataState } from '../../components/common/DataState';
import { PageHeader } from '../../components/common/PageHeader';
import { StatusChip } from '../../components/common/StatusChip';
import { useToast } from '../../components/common/Toast';
import { useAsync } from '../../hooks/useAsync';
import { useConfirmAction } from '../../hooks/useConfirmAction';
import { formatDateTime, fullName } from '../../utils/format';
import { useAuth } from '../auth/AuthContext';
import { listActiveRoles } from '../roles/rolesApi';
import { EffectivePermissions } from './EffectivePermissions';
import { UserFormDrawer } from './UserFormDrawer';
import { assignUserRole, getUser, removeUserRole, setUserActive } from './usersApi';

export function UserDetailPage() {
  const id = Number(useParams().id);
  const { can, user: me } = useAuth();
  const notify = useToast();
  const { ask, dialog } = useConfirmAction();
  const [editing, setEditing] = useState(false);
  const [roleToAdd, setRoleToAdd] = useState('');
  const [adding, setAdding] = useState(false);
  const user = useAsync(() => getUser(id), [id]);
  const isSelf = id === me?.id;
  const canAssign = can('users.assign_roles') && can('roles.view') && !isSelf;
  const roles = useAsync(() => (canAssign ? listActiveRoles() : Promise.resolve([])), [canAssign]);

  const u = user.data;
  const available = (roles.data ?? []).filter((r) => !u?.roles.some((held) => held.id === r.id));

  const addRole = async () => {
    if (!roleToAdd) return;
    setAdding(true);
    try {
      await assignUserRole(id, Number(roleToAdd));
      notify('success', 'Role assigned.');
      setRoleToAdd('');
      user.reload();
    } catch (error) {
      notify('error', error instanceof Error ? error.message : 'Could not assign the role.');
    } finally {
      setAdding(false);
    }
  };

  return (
    <>
      <PageHeader level={2} title={u ? fullName(u) : 'User'} subtitle={u?.username} back={{ to: '/uam/users', label: 'Users' }}
        actions={u && (
          <>
            {can('users.update') && <button className="btn" onClick={() => setEditing(true)}>Edit</button>}
            {can('users.deactivate') && !isSelf && (
              <button className={`btn ${u.is_active ? 'btn-danger' : 'btn-primary'}`} onClick={() => ask({
                title: u.is_active ? `Deactivate ${u.username}?` : `Activate ${u.username}?`,
                message: u.is_active ? 'They lose all access on their next request.' : 'They can sign in again.',
                confirmLabel: u.is_active ? 'Deactivate' : 'Activate', danger: u.is_active,
                success: u.is_active ? 'User deactivated.' : 'User activated.',
                run: () => setUserActive(id, !u.is_active).then(user.reload),
              })}>{u.is_active ? 'Deactivate' : 'Activate'}</button>
            )}
          </>
        )} />
      <DataState loading={user.loading} error={user.error} empty={u ? false : undefined} onRetry={user.reload}>
        {u && (
          <div className="grid-2">
            <section className="card span-4">
              <h2>Details</h2>
              <dl className="facts">
                <dt>Status</dt><dd><StatusChip active={u.is_active} /></dd>
                <dt>Email</dt><dd>{u.email}</dd>
                <dt>Last login</dt><dd>{formatDateTime(u.last_login)}</dd>
                <dt>Created</dt><dd>{formatDateTime(u.created_at)}{u.created_by ? ` · by user #${u.created_by}` : ' · system'}</dd>
                <dt>Updated</dt><dd>{formatDateTime(u.updated_at)}{u.updated_by ? ` · by user #${u.updated_by}` : ''}</dd>
              </dl>
            </section>
            <section className="card span-8">
              <h2>Roles</h2>
              {u.roles.length === 0 && <p className="muted">No roles assigned. This user cannot do anything yet.</p>}
              <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 8 }}>
                {u.roles.map((r) => (
                  <li key={r.id} style={{ display: 'flex', alignItems: 'center', gap: 8, justifyContent: 'space-between' }}>
                    <span>{r.name} <span className="code muted">{r.code}</span> {!r.is_active && <StatusChip active={false} />}</span>
                    {canAssign && (
                      <button className="btn btn-sm btn-danger" onClick={() => ask({
                        title: `Remove ${r.name}?`, message: `${u.username} loses the permissions this role grants, unless another role grants them too.`,
                        confirmLabel: 'Remove role', danger: true, success: 'Role removed.',
                        run: () => removeUserRole(id, r.id).then(user.reload),
                      })}>Remove</button>
                    )}
                  </li>
                ))}
              </ul>
              {canAssign && available.length > 0 && (
                <div className="toolbar" style={{ marginTop: 16, marginBottom: 0 }}>
                  <label className="visually-hidden" htmlFor="add-role">Role to assign</label>
                  <select id="add-role" value={roleToAdd} onChange={(e) => setRoleToAdd(e.target.value)}>
                    <option value="">Choose a role…</option>
                    {available.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
                  </select>
                  <button className="btn" onClick={addRole} disabled={!roleToAdd || adding}>{adding ? 'Assigning…' : 'Assign role'}</button>
                </div>
              )}
              {isSelf && <p className="muted" style={{ marginTop: 12 }}>You cannot change your own roles.</p>}
            </section>
            <section className="card span-12">
              <h2>Effective permissions</h2>
              <p className="muted" style={{ marginBottom: 12 }}>Derived from the user's active roles. Permissions cannot be assigned to users directly.</p>
              <EffectivePermissions permissions={u.permissions} />
            </section>
          </div>
        )}
      </DataState>
      <UserFormDrawer open={editing} user={u ?? null} onClose={() => setEditing(false)}
        onSaved={() => { setEditing(false); user.reload(); }} />
      {dialog}
    </>
  );
}
