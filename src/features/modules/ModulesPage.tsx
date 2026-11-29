import { useState } from 'react';
import { DataState } from '../../components/common/DataState';
import { PageHeader } from '../../components/common/PageHeader';
import { Pagination } from '../../components/common/Pagination';
import { SimpleFormDrawer, UPPER_CODE, UPPER_CODE_HINT } from '../../components/common/SimpleFormDrawer';
import { StatusChip } from '../../components/common/StatusChip';
import { useAsync } from '../../hooks/useAsync';
import { useConfirmAction } from '../../hooks/useConfirmAction';
import { useDebounced } from '../../hooks/useDebounced';
import type { Module } from '../../types/api';
import { useAuth } from '../auth/AuthContext';
import { createModule, listModules, updateModule } from './modulesApi';

const PAGE_SIZE = 20;

export function ModulesPage() {
  const { can } = useAuth();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<Module | null | undefined>(undefined);
  const term = useDebounced(search);
  const { ask, dialog } = useConfirmAction();
  const modules = useAsync(
    () => listModules({ page, page_size: PAGE_SIZE, search: term, is_active: status === '' ? null : status === 'true' }),
    [page, term, status],
  );
  const rows = modules.data?.results ?? [];

  const toggle = (m: Module) => ask({
    title: m.is_active ? `Deactivate ${m.name}?` : `Activate ${m.name}?`,
    message: m.is_active
      ? `Its ${m.permission_count} permission(s) stop granting access for every role until it is reactivated.`
      : 'Its permissions grant access again through their roles.',
    confirmLabel: m.is_active ? 'Deactivate' : 'Activate', danger: m.is_active,
    success: m.is_active ? 'Module deactivated.' : 'Module activated.',
    run: () => updateModule(m.id, { is_active: !m.is_active }).then(modules.reload),
  });

  return (
    <>
      <PageHeader level={2} title="Modules" subtitle="Modules group related permissions."
        actions={can('modules.create') && <button className="btn btn-primary" onClick={() => setEditing(null)}>+ Create module</button>} />
      <section className="card">
        <div className="toolbar" role="search">
          <label className="visually-hidden" htmlFor="module-search">Search modules</label>
          <input id="module-search" type="search" maxLength={100} placeholder="Search name or code" value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
          <label className="visually-hidden" htmlFor="module-status">Status</label>
          <select id="module-status" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
            <option value="">All statuses</option><option value="true">Active</option><option value="false">Inactive</option>
          </select>
        </div>
        <DataState loading={modules.loading} error={modules.error} onRetry={modules.reload}
          empty={!modules.loading && rows.length === 0 ? true : modules.data ? false : undefined} emptyTitle="No modules found">
          <div className="table-wrap">
            <table>
              <thead><tr><th>Module</th><th>Description</th><th>Permissions</th><th>Status</th><th><span className="visually-hidden">Actions</span></th></tr></thead>
              <tbody>
                {rows.map((m) => (
                  <tr key={m.id}>
                    <td>{m.name}<span className="sub code">{m.code}</span></td>
                    <td className="muted">{m.description || '—'}</td>
                    <td className="tabular">{m.permission_count}</td>
                    <td><StatusChip active={m.is_active} /></td>
                    <td className="row-actions">
                      {can('modules.update') && (
                        <>
                          <button className="btn btn-sm" onClick={() => setEditing(m)}>Edit</button>
                          <button className={`btn btn-sm ${m.is_active ? 'btn-danger' : ''}`} onClick={() => toggle(m)}>
                            {m.is_active ? 'Deactivate' : 'Activate'}
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {modules.data && <Pagination page={page} pageSize={PAGE_SIZE} count={modules.data.count} onPage={setPage} />}
        </DataState>
      </section>
      <SimpleFormDrawer open={editing !== undefined} title={editing ? `Edit ${editing.name}` : 'Create module'}
        initial={editing ?? null} codePattern={UPPER_CODE} codeHint={UPPER_CODE_HINT} onClose={() => setEditing(undefined)}
        onSave={(v) => (editing ? updateModule(editing.id, v) : createModule(v))}
        onSaved={() => { setEditing(undefined); modules.reload(); }} />
      {dialog}
    </>
  );
}
