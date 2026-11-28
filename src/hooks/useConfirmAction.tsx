import { useState } from 'react';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { useToast } from '../components/common/Toast';

interface Action {
  title: string;
  message: string;
  confirmLabel: string;
  danger?: boolean;
  success: string;
  run: () => Promise<unknown>;
}

/** Confirm-then-run for sensitive actions, with success/failure toasts. */
export function useConfirmAction() {
  const notify = useToast();
  const [action, setAction] = useState<Action | null>(null);
  const [busy, setBusy] = useState(false);

  const confirm = async () => {
    if (!action) return;
    setBusy(true);
    try {
      await action.run();
      notify('success', action.success);
      setAction(null);
    } catch (error) {
      notify('error', error instanceof Error ? error.message : 'The action failed.');
      setAction(null);
    } finally {
      setBusy(false);
    }
  };

  const dialog = (
    <ConfirmDialog open={action !== null} title={action?.title ?? ''} message={action?.message ?? ''}
      confirmLabel={action?.confirmLabel ?? 'Confirm'} danger={action?.danger} busy={busy}
      onConfirm={confirm} onCancel={() => { if (!busy) setAction(null); }} />
  );
  return { ask: setAction, dialog };
}
