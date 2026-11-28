import { useEffect, useState, useSyncExternalStore } from 'react';
import loader from '../../assets/wms-loader.svg';
import { pendingRequests } from '../../services/http';

const SHOW_AFTER_MS = 150; // fast calls never flash the loader

/** Small loader in the topbar, right side, while any API call is in flight (design.md §10). */
export function GlobalLoader() {
  const busy = useSyncExternalStore(pendingRequests.subscribe, () => pendingRequests.count() > 0);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!busy) return setVisible(false);
    const id = setTimeout(() => setVisible(true), SHOW_AFTER_MS);
    return () => clearTimeout(id);
  }, [busy]);

  return (
    <div className="global-loader" role="status" aria-live="polite">
      {visible && <img src={loader} alt="Loading" />}
    </div>
  );
}

/** Full-page loader for app start and lazy pages. */
export function PageLoader() {
  return <div className="boot"><img src={loader} alt="Loading" width={72} height={72} /></div>;
}
