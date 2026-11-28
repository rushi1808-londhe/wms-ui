import { Cell, Pie, PieChart, ResponsiveContainer } from 'recharts';
import type { OccupancySummary } from '../../types/api';

/** Current split of the 24 locations. Occupied red, free neutral grey (not green), labels carry the values. */
export function UtilisationDonut({ summary }: { summary: OccupancySummary }) {
  const data = [
    { name: 'Occupied', value: summary.occupied, fill: 'var(--critical)' },
    { name: 'Free', value: summary.free, fill: 'var(--transfer-tint)' },
  ];
  return (
    <>
      <div className="card-head"><div><h2>Utilisation now</h2><p className="card-sub">Share of the 24 storage locations</p></div></div>
      <div className="donut" role="img" aria-label={`${summary.occupancy_percent}% occupied: ${summary.occupied} occupied, ${summary.free} free`}>
        <ResponsiveContainer width="100%" height={220}>
          <PieChart>
            <Pie data={data} dataKey="value" innerRadius={72} outerRadius={96} startAngle={90} endAngle={-270}
              paddingAngle={summary.occupied && summary.free ? 2 : 0} stroke="none" isAnimationActive={false}>
              {data.map((d) => <Cell key={d.name} fill={d.fill} />)}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
        <div className="donut-center"><b className="tabular">{summary.occupancy_percent}%</b><span>occupied</span></div>
      </div>
      <ul className="donut-legend">
        <li><i className="dot dot-occupied" /> Occupied <b className="tabular">{summary.occupied}</b></li>
        <li><i className="dot dot-free" /> Free <b className="tabular">{summary.free}</b></li>
      </ul>
    </>
  );
}
