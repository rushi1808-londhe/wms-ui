import { useEffect, useState } from 'react';
import { DataState } from '../../components/common/DataState';
import { PageHeader } from '../../components/common/PageHeader';
import { Pagination } from '../../components/common/Pagination';
import { SimpleFormDrawer } from '../../components/common/SimpleFormDrawer';
import { StatusChip } from '../../components/common/StatusChip';
import { useAsync } from '../../hooks/useAsync';
import { useConfirmAction } from '../../hooks/useConfirmAction';
import { useDebounced } from '../../hooks/useDebounced';
import type { Permission } from '../../types/api';
import { useAuth } from '../auth/AuthContext';
import { allModules } from '../modules/modulesApi';
import { createPermission, listPermissions, updatePermission } from './permissionsApi';

const PAGE_SIZE = 20;
const PERMISSION_CODE = /^[a-z][a-z0-9_]*\.[a-z][a-z0-9_]*$/;

export function PermissionsPage() {
  const { can } = useAuth();
  const [search, setSearch] = useState('');
  const [moduleId, setModuleId] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<Permission | null | undefined>(undefined);
  const [formModule, setFormModule] = useState('');
  const term = useDebounced(search);
  const { ask, dialog } = useConfirmAction();

  const modules = useAsync(() => (can('modules.view') ? allModules() : Promise.resolve([])), []);
  const permissions = useAsync(
    () => listPermissions({ page, page_size: PAGE_SIZE, search: term, module_id: moduleId ? Number(moduleId) : null, is_active: status === '' ? null : status === 'true' }),
    [page, term, moduleId, status],
  );
  const rows = permissions.data?.results ?? [];
  useEffect(() => { if (editing !== undefined) setFormModule(editing ? String(editing.module_id) : moduleId); }, [editing, moduleId]);

  const toggle = (p: Permission) => ask({
    title: p.is_active ? `Deactivate ${p.code}?` : `Activate ${p.code}?`,
    message: p.is_active ? 'No role grants this permission until it is reactivated.' : 'Roles that hold it grant it again.',
    confirmLabel: p.is_active ? 'Deactivate' : 'Activate', danger: p.is_active,
    success: p.is_active ? 'Permission deactivated.' : 'Permission activated.',
    run: () => updatePermission(p.id, { is_active: !p.is_active }).then(permissions.reload),
  });

  const moduleSelect = (
    <div className="field">
      <label htmlFor="perm-module">Module</label>
      <select id="perm-module" value={formModule} onChange={(e) => setFormModule(e.target.value)} required>
        <option value="" disabled>Choose a module…</option>
        {modules.data?.map((m) => <option key={m.id} value={m.id}>{m.name}{m.is_active ? '' : ' (inactive)'}</option>)}
      </select>
    </div>
  );

  return (
    <>
      <PageHeader level={2} title="Permissions" subtitle="The catalogue of actions roles can grant. Each belongs to one module."
        actions={can('permissions.create') && can('modules.view') && (
          <button className="btn btn-primary" onClick={() => setEditing(null)}>+ Create permission</button>
        )} />
      <section className="card">
        <div className="toolbar" role="search">
          <label className="visually-hidden" htmlFor="perm-search">Search permissions</label>
          <input id="perm-search" type="search" maxLength={100} placeholder="Search name or code" value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
          {(modules.data?.length ?? 0) > 0 && (
            <>
              <label className="visually-hidden" htmlFor="perm-filter-module">Module</label>
              <select id="perm-filter-module" value={moduleId} onChange={(e) => { setModuleId(e.target.value); setPage(1); }}>
                <option value="">All modules</option>
                {modules.data?.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
              </select>
            </>
          )}
          <label className="visually-hidden" htmlFor="perm-status">Status</label>
          <select id="perm-status" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
            <option value="">All statuses</option><option value="true">Active</option><option value="false">Inactive</option>
          </select>
        </div>
        <DataState loading={permissions.loading} error={permissions.error} onRetry={permissions.reload}
          empty={!permissions.loading && rows.length === 0 ? true : permissions.data ? false : undefined} emptyTitle="No permissions found">
          <div className="table-wrap">
            <table>
              <thead><tr><th>Permission</th><th>Module</th><th>Description</th><th>Status</th><th><span className="visually-hidden">Actions</span></th></tr></thead>
              <tbody>
                {rows.map((p) => (
                  <tr key={p.id}>
                    <td>{p.name}<span className="sub code">{p.code}</span></td>
                    <td>{p.module_name}{!p.module_is_active && <span className="sub">Module inactive</span>}</td>
                    <td className="muted">{p.description || '—'}</td>
                    <td><StatusChip active={p.is_active} /></td>
                    <td className="row-actions">
                      {can('permissions.update') && (
                        <>
                          {can('modules.view') && <button className="btn btn-sm" onClick={() => setEditing(p)}>Edit</button>}
                          <button className={`btn btn-sm ${p.is_active ? 'btn-danger' : ''}`} onClick={() => toggle(p)}>
                            {p.is_active ? 'Deactivate' : 'Activate'}
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {permissions.data && <Pagination page={page} pageSize={PAGE_SIZE} count={permissions.data.count} onPage={setPage} />}
        </DataState>
      </section>
      <SimpleFormDrawer open={editing !== undefined} title={editing ? `Edit ${editing.code}` : 'Create permission'} codeMax={100}
        initial={editing ?? null} codePattern={PERMISSION_CODE} codeHint="Form module.action in lower case, e.g. pallet.move."
        extra={moduleSelect} onClose={() => setEditing(undefined)}
        onSave={(v) => {
          const module_id = Number(formModule);
          if (!module_id) return Promise.reject(new Error('Choose a module.'));
          return editing ? updatePermission(editing.id, { ...v, module_id }) : createPermission({ ...v, module_id });
        }}
        onSaved={() => { setEditing(undefined); permissions.reload(); }} />
      {dialog}
    </>
  );
}
