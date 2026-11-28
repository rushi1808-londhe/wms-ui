import { useState } from 'react';
import { Bar, BarChart, CartesianGrid, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { HistoryPoint } from '../../types/api';
import { CRITICAL_PERCENT } from '../../utils/capacity';

interface Props { history: HistoryPoint[]; capacity: number }
type Row = HistoryPoint & { label: string; isToday: boolean };

const dayLabel = (iso: string) => new Date(`${iso}T00:00:00`).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric' });
const fullDay = (iso: string) => new Date(`${iso}T00:00:00`).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'short' });

function TrendTooltip({ row }: { row?: Row }) {
  if (!row) return null;
  return (
    <div className="chart-tooltip">
      <strong>{row.isToday ? 'Today (now)' : `${fullDay(row.date)} · end of day`}</strong>
      <span><i className="dot dot-occupied" /> {row.occupied} occupied</span>
      <span><i className="dot dot-free" /> {row.free} free</span>
    </div>
  );
}

/**
 * Occupied locations at the end of each day. One coloured series (occupied, red as on the map) on a neutral
 * capacity track, so free space never relies on telling red from green. Table view carries the same numbers.
 */
export function OccupancyChart({ history, capacity }: Props) {
  const [asTable, setAsTable] = useState(false);
  const rows: Row[] = history.map((h, i) => ({ ...h, label: i === history.length - 1 ? 'Today' : dayLabel(h.date), isToday: i === history.length - 1 }));
  const peak = rows.reduce((max, r) => Math.max(max, r.occupied), 0);
  const avg = rows.length ? rows.reduce((s, r) => s + r.occupied, 0) / rows.length : 0;

  return (
    <>
      <div className="card-head">
        <div>
          <h2>Occupancy trend</h2>
          <p className="card-sub">Pallets stored at the end of each day, last 7 days</p>
        </div>
        <div className="seg" role="group" aria-label="View">
          <button className={!asTable ? 'on' : ''} aria-pressed={!asTable} onClick={() => setAsTable(false)}>Chart</button>
          <button className={asTable ? 'on' : ''} aria-pressed={asTable} onClick={() => setAsTable(true)}>Table</button>
        </div>
      </div>
      <div className="mini-stats">
        <span><b className="tabular">{rows.at(-1)?.occupied ?? 0}</b> today</span>
        <span><b className="tabular">{peak}</b> 7-day peak</span>
        <span><b className="tabular">{avg.toFixed(1)}</b> daily average</span>
      </div>
      {asTable ? (
        <div className="table-wrap">
          <table>
            <thead><tr><th>Day</th><th>Occupied</th><th>Free</th><th>Occupancy</th></tr></thead>
            <tbody>{rows.map((r) => (
              <tr key={r.date}><td>{r.isToday ? 'Today' : fullDay(r.date)}</td><td className="tabular">{r.occupied}</td>
                <td className="tabular">{r.free}</td><td className="tabular">{capacity ? Math.round((r.occupied / capacity) * 1000) / 10 : 0}%</td></tr>
            ))}</tbody>
          </table>
        </div>
      ) : (
        <div className="chart-box" role="img"
          aria-label={`Occupied locations per day: ${rows.map((r) => `${r.label} ${r.occupied}`).join(', ')}. Use the Table view for exact values.`}>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={rows} margin={{ top: 16, right: 8, bottom: 0, left: -12 }} barCategoryGap="28%">
              <CartesianGrid vertical={false} stroke="var(--border)" />
              <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: 'var(--muted)', fontSize: 12 }} />
              <YAxis domain={[0, capacity]} ticks={[0, capacity / 4, capacity / 2, (capacity * 3) / 4, capacity]}
                tickLine={false} axisLine={false} tick={{ fill: 'var(--muted)', fontSize: 12 }} allowDecimals={false} />
              <Tooltip content={(p) => <TrendTooltip row={p.active ? (p.payload?.[0]?.payload as Row | undefined) : undefined} />} cursor={{ fill: 'rgb(23 24 27 / .04)', radius: 8 }} />
              <ReferenceLine y={(capacity * CRITICAL_PERCENT) / 100} stroke="var(--critical-text)" strokeDasharray="4 4"
                label={{ value: '90% alert', position: 'insideTopRight', fill: 'var(--critical-text)', fontSize: 12 }} />
              <Bar dataKey="occupied" name="Occupied" fill="var(--critical)" radius={[6, 6, 0, 0]} maxBarSize={40}
                background={{ fill: 'var(--transfer-tint)', radius: 6 }} isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </>
  );
}
