import { useEffect } from 'react';

/** Call `tick` every `ms` while the tab is visible (the brief needs changes visible within 5s). */
export function usePolling(tick: () => void, ms = 3000) {
  useEffect(() => {
    const id = setInterval(() => { if (!document.hidden) tick(); }, ms);
    return () => clearInterval(id);
  }, [tick, ms]);
}
