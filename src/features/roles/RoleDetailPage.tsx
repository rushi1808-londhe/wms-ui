import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { DataState } from '../../components/common/DataState';
import { PageHeader } from '../../components/common/PageHeader';
import { SimpleFormDrawer, UPPER_CODE, UPPER_CODE_HINT } from '../../components/common/SimpleFormDrawer';
import { StatusChip, TypeChip } from '../../components/common/StatusChip';
import { useToast } from '../../components/common/Toast';
import { useAsync } from '../../hooks/useAsync';
import { useConfirmAction } from '../../hooks/useConfirmAction';
import { ApiError } from '../../services/http';
import type { Permission } from '../../types/api';
import { formatDateTime, groupBy } from '../../utils/format';
import { useAuth } from '../auth/AuthContext';
import { allPermissions } from '../permissions/permissionsApi';
import { roleToggleAction } from './RolesPage';
import { getRole, getRolePermissions, replaceRolePermissions, updateRole } from './rolesApi';

const ADMIN_ROLE = 'ADMIN';

export function RoleDetailPage() {
  const id = Number(useParams().id);
  const { can, user: me, refreshUser } = useAuth();
  const notify = useToast();
  const { ask, dialog } = useConfirmAction();
  const [editing, setEditing] = useState(false);
  const role = useAsync(() => getRole(id), [id]);
  const data = useAsync(() => Promise.all([allPermissions(), getRolePermissions(id)]), [id]);

  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [saving, setSaving] = useState(false);
  const assigned = useMemo(() => new Set(data.data?.[1].map((p) => p.id)), [data.data]);
  useEffect(() => setSelected(new Set(assigned)), [assigned]);

  const r = role.data;
  const holdsRole = me?.roles.some((held) => held.id === id) ?? false;
  const lockedReason =
    r?.code === ADMIN_ROLE ? 'The Administrator role always holds every permission.'
      : holdsRole ? 'You hold this role, so you cannot change its permissions.'
        : !can('roles.assign_permissions') ? 'You can view these permissions but not change them.'
          : undefined;
  const editable = r !== undefined && lockedReason === undefined;

  const changes = [...selected].filter((p) => !assigned.has(p)).length + [...assigned].filter((p) => !selected.has(p)).length;
  const groups = groupBy(data.data?.[0] ?? [], (p) => p.module_name);

  const toggle = (ids: number[], on: boolean) => setSelected((prev) => {
    const next = new Set(prev);
    ids.forEach((pid) => (on ? next.add(pid) : next.delete(pid)));
    return next;
  });

  const save = async () => {
    setSaving(true);
    try {
      await replaceRolePermissions(id, [...selected]);
      notify('success', 'Permissions saved.');
      data.reload();
      role.reload();
      await refreshUser(); // keep my own navigation accurate if I share effects with this role
    } catch (error) {
      notify('error', error instanceof ApiError ? error.message : 'Could not save permissions.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <PageHeader level={2} title={r?.name ?? 'Role'} subtitle={r?.description || r?.code} back={{ to: '/uam/roles', label: 'Roles' }}
        actions={r && (
          <>
            {can('roles.update') && <button className="btn" onClick={() => setEditing(true)}>Edit</button>}
            {can('roles.deactivate') && !(r.is_system && r.is_active) && (
              <button className={`btn ${r.is_active ? 'btn-danger' : 'btn-primary'}`}
                onClick={() => ask(roleToggleAction(r, role.reload))}>{r.is_active ? 'Deactivate' : 'Activate'}</button>
            )}
          </>
        )} />

      <div className="grid-2">
        <section className="card span-4">
          <h2>Details</h2>
          <DataState loading={role.loading} error={role.error} empty={r ? false : undefined} onRetry={role.reload}>
            {r && (
              <dl className="facts">
                <dt>Code</dt><dd className="code">{r.code}</dd>
                <dt>Type</dt><dd><TypeChip system={r.is_system} /></dd>
                <dt>Status</dt><dd><StatusChip active={r.is_active} /></dd>
                <dt>Users</dt><dd className="tabular">{r.user_count}</dd>
                <dt>Permissions</dt><dd className="tabular">{r.permission_count}</dd>
                <dt>Created</dt><dd>{formatDateTime(r.created_at)}</dd>
                <dt>Updated</dt><dd>{formatDateTime(r.updated_at)}{r.updated_by ? ` · by user #${r.updated_by}` : ''}</dd>
              </dl>
            )}
          </DataState>
        </section>

        <section className="card span-8">
          <div className="card-head">
            <h2>Permissions</h2>
            {lockedReason && <span className="muted">{lockedReason}</span>}
          </div>
          <DataState loading={data.loading} error={data.error} onRetry={data.reload}
            empty={data.data ? groups.length === 0 : undefined} emptyTitle="No permissions exist yet">
            {groups.map(([moduleName, perms]) => (
              <ModuleGroup key={moduleName} name={moduleName} permissions={perms} selected={selected}
                disabled={!editable || saving} onToggle={toggle} />
            ))}
            {editable && (
              <div className="sticky-save">
                <span className="muted">{changes ? `${changes} unsaved change${changes > 1 ? 's' : ''}` : 'No changes'}</span>
                <div className="actions">
                  <button className="btn" disabled={!changes || saving} onClick={() => setSelected(new Set(assigned))}>Reset</button>
                  <button className="btn btn-primary" disabled={!changes || saving} onClick={save}>
                    {saving ? 'Saving…' : 'Save changes'}
                  </button>
                </div>
              </div>
            )}
          </DataState>
        </section>
      </div>

      <SimpleFormDrawer open={editing} title={`Edit ${r?.name ?? 'role'}`} initial={r ?? null}
        codePattern={UPPER_CODE} codeHint={UPPER_CODE_HINT} onClose={() => setEditing(false)}
        onSave={(v) => updateRole(id, v)} onSaved={() => { setEditing(false); role.reload(); }} />
      {dialog}
    </>
  );
}

interface GroupProps {
  name: string;
  permissions: Permission[];
  selected: Set<number>;
  disabled: boolean;
  onToggle: (ids: number[], on: boolean) => void;
}

function ModuleGroup({ name, permissions, selected, disabled, onToggle }: GroupProps) {
  const ids = permissions.map((p) => p.id);
  const count = ids.filter((pid) => selected.has(pid)).length;
  const moduleInactive = !permissions[0]?.module_is_active;
  return (
    <section className="module-group" aria-label={`${name} permissions`}>
      <header>
        <label className="check">
          <input type="checkbox" disabled={disabled} checked={count === ids.length}
            ref={(el) => { if (el) el.indeterminate = count > 0 && count < ids.length; }}
            onChange={(e) => onToggle(ids, e.target.checked)} />
          <span>{name}</span>
        </label>
        <span className="muted tabular">
          {count} of {ids.length} selected {moduleInactive && <span className="chip chip-inactive">Module inactive</span>}
        </span>
      </header>
      <ul>
        {permissions.map((p) => (
          <li key={p.id}>
            <label className="check">
              <input type="checkbox" disabled={disabled} checked={selected.has(p.id)} onChange={(e) => onToggle([p.id], e.target.checked)} />
              <span>
                {p.name} {!p.is_active && <span className="chip chip-inactive">Inactive</span>}
                <small><span className="code">{p.code}</span>{p.description ? ` — ${p.description}` : ''}</small>
              </span>
            </label>
          </li>
        ))}
      </ul>
    </section>
  );
}
