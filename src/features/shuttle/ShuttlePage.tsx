import { useCallback } from 'react';
import { DataState } from '../../components/common/DataState';
import { PageHeader } from '../../components/common/PageHeader';
import { useAsync } from '../../hooks/useAsync';
import { usePolling } from '../../hooks/usePolling';
import type { Shuttle } from '../../types/api';
import { formatDateTime } from '../../utils/format';
import { listShuttles } from '../warehouse/warehouseApi';

const STATUS: Record<Shuttle['status'], { label: string; chip: string }> = {
  idle: { label: 'Idle', chip: 'chip-active' },
  moving: { label: 'Moving', chip: 'chip-system' },
  charging: { label: 'Charging', chip: 'chip-near' },
  maintenance: { label: 'Maintenance', chip: 'chip-near' },
  offline: { label: 'Offline', chip: 'chip-critical' },
};

export function ShuttlePage() {
  const shuttles = useAsync(() => listShuttles(true), []);
  const poll = useCallback(() => shuttles.reload(), [shuttles.reload]); // eslint-disable-line react-hooks/exhaustive-deps
  usePolling(poll, 5000);
  const rows = shuttles.data ?? [];

  return (
    <>
      <PageHeader title="Shuttle" subtitle="Status and battery of the warehouse shuttle." />
      <DataState loading={shuttles.loading} error={shuttles.error} onRetry={shuttles.reload}
        empty={shuttles.data ? rows.length === 0 : undefined} emptyTitle="No shuttle registered">
        <div className="grid-2">
          {rows.map((s) => {
            const low = s.battery_percent < 20;
            return (
              <section key={s.id} className="card span-6">
                <div className="card-head">
                  <h2>{s.identifier}</h2>
                  <span className={`chip ${STATUS[s.status].chip}`}>{STATUS[s.status].label}</span>
                </div>
                <span className="kpi-label">Battery</span>
                <div className="kpi-value tabular">{s.battery_percent}%</div>
                <div className="meter" role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={s.battery_percent}
                  aria-label={`Battery ${s.battery_percent}%`}>
                  <span className={low ? 'meter-low' : ''} style={{ width: `${s.battery_percent}%` }} />
                </div>
                {low && <p className="error" style={{ marginTop: 8 }}>Low battery: send the shuttle to charge.</p>}
                <p className="muted" style={{ marginTop: 12 }}>Last update {formatDateTime(s.updated_at)}</p>
              </section>
            );
          })}
        </div>
      </DataState>
    </>
  );
}
