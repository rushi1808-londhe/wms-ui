import { DataState } from '../../components/common/DataState';
import { useAsync } from '../../hooks/useAsync';
import { formatDateTime } from '../../utils/format';
import { listPallets } from '../warehouse/warehouseApi';

/** The latest load/unload events, newest first (each pallet's most recent event). */
export function RecentActivity() {
  const recent = useAsync(() => listPallets({ status: 'all', page_size: 6 }), []);
  const rows = recent.data?.results ?? [];
  return (
    <>
      <div className="card-head"><div><h2>Recent activity</h2><p className="card-sub">Latest loads and unloads</p></div></div>
      <DataState loading={recent.loading} error={recent.error} onRetry={recent.reload}
        empty={recent.data ? rows.length === 0 : undefined} emptyTitle="No activity yet">
        <ol className="activity">
          {rows.map((p) => {
            const unloaded = Boolean(p.unloaded_at);
            return (
              <li key={p.id}>
                <span className={`activity-dot ${unloaded ? 'out' : 'in'}`} aria-hidden="true" />
                <div>
                  <p><b>{unloaded ? 'Unloaded' : 'Loaded'}</b> {p.pallet_number} {unloaded ? 'from' : 'into'} <b>{p.location_code}</b></p>
                  <p className="muted small">{p.item_name} · {p.quantity} units</p>
                  <p className="muted small">{formatDateTime(unloaded ? p.unloaded_at : p.loaded_at)} · {(unloaded ? p.unloaded_by_username : p.loaded_by_username) ?? 'system'}</p>
                </div>
              </li>
            );
          })}
        </ol>
      </DataState>
    </>
  );
}
