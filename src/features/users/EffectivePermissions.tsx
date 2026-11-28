import type { EffectivePermission } from '../../types/api';
import { groupBy } from '../../utils/format';

/** Read-only list of what a user can do, derived by the backend from their active roles. */
export function EffectivePermissions({ permissions }: { permissions: EffectivePermission[] }) {
  if (permissions.length === 0) {
    return <p className="muted">No permissions. Permissions come only from active roles.</p>;
  }
  return (
    <dl className="facts">
      {groupBy(permissions, (p) => p.module_name).map(([module, items]) => (
        <div key={module} style={{ display: 'contents' }}>
          <dt>{module}</dt>
          <dd className="chips">{items.map((p) => <span key={p.code} className="chip chip-plain" title={p.code}>{p.name}</span>)}</dd>
        </div>
      ))}
    </dl>
  );
}
