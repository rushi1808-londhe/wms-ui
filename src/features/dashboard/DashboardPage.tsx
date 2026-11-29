import { useState } from 'react';
import { DataState } from '../../components/common/DataState';
import { PageHeader } from '../../components/common/PageHeader';
import { Pagination } from '../../components/common/Pagination';
import { useAsync } from '../../hooks/useAsync';
import { useDebounced } from '../../hooks/useDebounced';
import { formatDateTime } from '../../utils/format';
import { OccupancyKpis } from '../warehouse/OccupancyKpis';
import { getDashboard, listPallets } from '../warehouse/warehouseApi';
import { OccupancyChart } from './OccupancyChart';
import { RecentActivity } from './RecentActivity';
import { UtilisationDonut } from './UtilisationDonut';

const PAGE_SIZE = 10;

export function DashboardPage() {
  const dashboard = useAsync(() => getDashboard(), []);
  const [status, setStatus] = useState<'stored' | 'unloaded' | 'all'>('stored');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const term = useDebounced(search);
  const pallets = useAsync(() => listPallets({ status, search: term, page, page_size: PAGE_SIZE }), [status, term, page]);
  const rows = pallets.data?.results ?? [];

  return (
    <>
      <PageHeader title="Dashboard" subtitle="Live occupancy, the 7-day trend and every pallet movement." />
      <DataState loading={dashboard.loading} error={dashboard.error} empty={dashboard.data ? false : undefined} onRetry={dashboard.reload}>
        {dashboard.data && (
          <>
            <OccupancyKpis summary={dashboard.data.summary} />
            <div className="grid-2">
              <section className="card span-8"><OccupancyChart history={dashboard.data.history} capacity={dashboard.data.summary.storage_locations} /></section>
              <section className="card span-4"><UtilisationDonut summary={dashboard.data.summary} /></section>
            </div>
          </>
        )}
      </DataState>
      <div className="grid-2">
        <section className="card span-4"><RecentActivity /></section>
      <section className="card span-8">
        <div className="card-head"><div><h2>Pallets</h2><p className="card-sub">Search every pallet, stored or unloaded</p></div></div>
        <div className="toolbar" role="search">
          <label className="visually-hidden" htmlFor="pallet-search">Search pallets</label>
          <input id="pallet-search" type="search" maxLength={100} placeholder="Search pallet, barcode, item or location" value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
          <label className="visually-hidden" htmlFor="pallet-status">Status</label>
          <select id="pallet-status" value={status} onChange={(e) => { setStatus(e.target.value as typeof status); setPage(1); }}>
            <option value="stored">Stored now</option><option value="unloaded">Unloaded</option><option value="all">All</option>
          </select>
        </div>
        <DataState loading={pallets.loading} error={pallets.error} onRetry={pallets.reload}
          empty={!pallets.loading && rows.length === 0 ? true : pallets.data ? false : undefined} emptyTitle="No pallets found">
          <div className="table-wrap">
            <table>
              <thead><tr><th>Pallet</th><th>Item</th><th>Qty</th><th>Location</th><th>Loaded</th><th>Unloaded</th></tr></thead>
              <tbody>
                {rows.map((p) => (
                  <tr key={p.id}>
                    <td>{p.pallet_number}<span className="sub code">{p.barcode}</span></td>
                    <td>{p.item_name}</td>
                    <td className="tabular">{p.quantity}</td>
                    <td>{p.location_code}</td>
                    <td className="tabular">{formatDateTime(p.loaded_at)}<span className="sub">{p.loaded_by_username ?? '—'}</span></td>
                    <td className="tabular">{p.unloaded_at ? <>{formatDateTime(p.unloaded_at)}<span className="sub">{p.unloaded_by_username ?? '—'}</span></> : <span className="chip chip-occupied">Stored</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {pallets.data && <Pagination page={page} pageSize={PAGE_SIZE} count={pallets.data.count} onPage={setPage} />}
        </DataState>
      </section>
      </div>
    </>
  );
}
