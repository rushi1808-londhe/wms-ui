import type { MapCell, WarehouseMap } from '../../types/api';

const LABEL = { free: 'Free', occupied: 'Occupied', transfer: 'Transfer' } as const;

interface Props { map: WarehouseMap; selected?: string; onSelect: (cell: MapCell) => void }

/** 5x5 slot map: columns A–E, rows 1–5. Colour is always paired with a text label (design.md §11). */
export function WarehouseGrid({ map, selected, onSelect }: Props) {
  const byCode = new Map(map.cells.map((c) => [c.code, c]));
  return (
    <div className="slot-map-wrap">
      <div className="slot-map" role="grid" aria-label="Warehouse map, columns A to E, rows 1 to 5">
        <div role="row" className="slot-row">
          <span className="slot-axis" aria-hidden="true" />
          {map.columns.map((c) => <span key={c} role="columnheader" className="slot-axis">{c}</span>)}
        </div>
        {map.rows.map((row) => (
          <div role="row" key={row} className="slot-row">
            <span role="rowheader" className="slot-axis">{row}</span>
            {map.columns.map((column) => {
              const cell = byCode.get(`${column}${row}`);
              if (!cell) return <span key={column} role="gridcell" className="slot slot-missing" />;
              const detail = cell.pallet ? `, pallet ${cell.pallet.pallet_number}` : '';
              return (
                <span key={column} role="gridcell">
                  <button type="button" className={`slot slot-${cell.status} ${selected === cell.code ? 'slot-selected' : ''}`}
                    onClick={() => onSelect(cell)} disabled={cell.status === 'transfer'}
                    aria-label={`${cell.code}, ${LABEL[cell.status]}${detail}`}
                    title={cell.pallet ? `${cell.code} · ${cell.pallet.pallet_number} · ${cell.pallet.item_name}` : `${cell.code} · ${LABEL[cell.status]}`}>
                    <span className="slot-code">{cell.status === 'transfer' ? 'A1 Transfer' : cell.code}</span>
                    <span className="slot-status">{cell.status === 'transfer' ? 'Transfer' : LABEL[cell.status]}</span>
                    {cell.pallet && <span className="slot-pallet">{cell.pallet.pallet_number}</span>}
                  </button>
                </span>
              );
            })}
          </div>
        ))}
      </div>
      <ul className="legend" aria-label="Legend">
        <li><span className="swatch slot-free" /> Free</li>
        <li><span className="swatch slot-occupied" /> Occupied</li>
        <li><span className="swatch slot-transfer" /> A1 Transfer point</li>
      </ul>
    </div>
  );
}
