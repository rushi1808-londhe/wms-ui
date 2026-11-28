import { useCallback, useState } from 'react';
import { DataState } from '../../components/common/DataState';
import { Modal } from '../../components/common/Modal';
import { PageHeader } from '../../components/common/PageHeader';
import { useAsync } from '../../hooks/useAsync';
import { useConfirmAction } from '../../hooks/useConfirmAction';
import { usePolling } from '../../hooks/usePolling';
import type { MapCell } from '../../types/api';
import { formatDateTime } from '../../utils/format';
import { useAuth } from '../auth/AuthContext';
import { LoadPalletDrawer } from './LoadPalletDrawer';
import { OccupancyKpis } from './OccupancyKpis';
import { WarehouseGrid } from './WarehouseGrid';
import { getMap, unloadPallet } from './warehouseApi';

export function MapPage() {
  const { can } = useAuth();
  const map = useAsync(() => getMap(true), []); // quiet: the map polls; first load shows a skeleton
  const poll = useCallback(() => map.reload(), [map.reload]); // eslint-disable-line react-hooks/exhaustive-deps
  usePolling(poll);
  const { ask, dialog } = useConfirmAction();
  const [selected, setSelected] = useState<string>();
  const [loadAt, setLoadAt] = useState<string | null>(null); // null = closed, '' = no preset location

  const cells = map.data?.cells ?? [];
  const current = cells.find((c) => c.code === selected); // always the latest polled state
  const freeCodes = cells.filter((c) => c.status === 'free').map((c) => c.code);
  const canLoad = can('pallet.load');

  const select = (cell: MapCell) => {
    if (cell.status === 'free' && canLoad) setLoadAt(cell.code);
    else setSelected(cell.code);
  };

  const unload = () => {
    const pallet = current?.pallet;
    if (!current || !pallet) return;
    ask({
      title: `Unload ${pallet.pallet_number} from ${current.code}?`,
      message: `${pallet.quantity} × ${pallet.item_name} will be marked as unloaded and ${current.code} becomes free.`,
      confirmLabel: 'Unload pallet', danger: true,
      success: `Pallet ${pallet.pallet_number} unloaded from ${current.code}.`,
      run: async () => { await unloadPallet(current.code, pallet.id); setSelected(undefined); map.reload(); },
    });
  };

  return (
    <>
      <PageHeader title="Map" subtitle="Live view of the 5×5 warehouse. Updates every 3 seconds."
        actions={canLoad && (
          <button className="btn btn-primary" onClick={() => setLoadAt('')} disabled={!freeCodes.length}>+ Load pallet</button>
        )} />
      <DataState loading={map.loading} error={map.error} empty={map.data ? false : undefined} onRetry={map.reload}>
        {map.data && (
          <>
            <OccupancyKpis summary={map.data.summary} />
            <section className="card">
              <div className="card-head">
                <h2>Slot map</h2>
                <span className="muted">{canLoad ? 'Select a free cell to load, an occupied cell for details.' : 'Select an occupied cell for details.'}</span>
              </div>
              <WarehouseGrid map={map.data} selected={selected} onSelect={select} />
            </section>
          </>
        )}
      </DataState>

      <Modal open={selected !== undefined} title={current ? `Location ${current.code}` : 'Location'} onClose={() => setSelected(undefined)}>
        {current?.pallet ? (
          <div className="form">
            <dl className="facts">
              <dt>Status</dt><dd><span className="chip chip-occupied">Occupied</span></dd>
              <dt>Pallet number</dt><dd>{current.pallet.pallet_number}</dd>
              <dt>Barcode</dt><dd className="code">{current.pallet.barcode}</dd>
              <dt>Item</dt><dd>{current.pallet.item_name}</dd>
              <dt>Quantity</dt><dd className="tabular">{current.pallet.quantity}</dd>
              <dt>Loaded</dt><dd>{formatDateTime(current.pallet.loaded_at)}{current.pallet.loaded_by_username ? ` by ${current.pallet.loaded_by_username}` : ''}</dd>
            </dl>
            {can('pallet.unload') && <button className="btn btn-danger" onClick={unload}>Unload pallet</button>}
          </div>
        ) : current?.status === 'occupied' ? (
          <p className="muted">This location is occupied. You do not have permission to see pallet details.</p>
        ) : (
          <p className="muted">{current ? `${current.code} is free.` : 'This location has changed.'}</p>
        )}
      </Modal>

      {canLoad && (
        <LoadPalletDrawer open={loadAt !== null} freeCodes={freeCodes} initialCode={loadAt || undefined}
          onClose={() => setLoadAt(null)} onLoaded={() => { setLoadAt(null); map.reload(); }} />
      )}
      {dialog}
    </>
  );
}
