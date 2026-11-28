import { Icon, type IconName } from '../../components/layout/icons';
import type { OccupancySummary } from '../../types/api';
import { CAPACITY_LABEL, capacityLevel } from '../../utils/capacity';

interface Tile { label: string; value: string | number; note: string; icon: IconName; tone: string }

/** KPI row + labelled capacity alert (design.md §2, §6, §11). Shared by Map and Dashboard. */
export function OccupancyKpis({ summary }: { summary: OccupancySummary }) {
  const level = capacityLevel(summary.occupied, summary.storage_locations);
  const tiles: Tile[] = [
    { label: 'Storage locations', value: summary.storage_locations, note: 'A1 transfer point excluded', icon: 'map', tone: 'neutral' },
    { label: 'Occupied', value: summary.occupied, note: 'Pallets stored now', icon: 'box', tone: 'occupied' },
    { label: 'Free', value: summary.free, note: 'Locations ready to load', icon: 'check', tone: 'free' },
  ];
  return (
    <>
      {summary.capacity_alert && (
        <div className="alert alert-critical" role="alert">
          <strong>Capacity alert:</strong> the warehouse is {summary.occupancy_percent}% full. Unload pallets before loading more.
        </div>
      )}
      <div className="kpis">
        {tiles.map((t) => (
          <section key={t.label} className="card kpi">
            <div className="kpi-top">
              <span className="kpi-label">{t.label}</span>
              <span className={`kpi-icon kpi-icon-${t.tone}`} aria-hidden="true"><Icon name={t.icon} size={18} /></span>
            </div>
            <span className="kpi-value tabular">{t.value}</span>
            <span className="kpi-note">{t.note}</span>
          </section>
        ))}
        <section className="card kpi">
          <div className="kpi-top">
            <span className="kpi-label">Occupancy</span>
            <span className={`chip chip-level-${level}`}>{CAPACITY_LABEL[level]}</span>
          </div>
          <span className="kpi-value tabular">{summary.occupancy_percent}%</span>
          <div className={`progress progress-${level}`} role="meter" aria-valuemin={0} aria-valuemax={100}
            aria-valuenow={summary.occupancy_percent} aria-label={`Occupancy ${summary.occupancy_percent}%`}>
            <span style={{ width: `${Math.min(summary.occupancy_percent, 100)}%` }} />
            <i style={{ left: '90%' }} title="90% alert" />
          </div>
          <span className="kpi-note">{summary.occupied} of {summary.storage_locations} locations</span>
        </section>
      </div>
    </>
  );
}
