import { useEffect, useId, useRef, type FormEvent, type ReactNode } from 'react';

interface Props {
  open: boolean;
  title: string;
  onClose: () => void;
  onSubmit?: () => void;
  submitLabel?: string;
  submitting?: boolean;
  children: ReactNode;
}

/** Centered modal on the native <dialog>: focus trap, Escape and backdrop come from the browser. */
export function Modal({ open, title, onClose, onSubmit, submitLabel = 'Save', submitting = false, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId(); // several drawers can share a page
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!submitting) onSubmit?.();
  };

  return (
    <dialog ref={ref} className="modal" aria-labelledby={titleId} onClose={onClose}
      onCancel={(e) => { if (submitting) e.preventDefault(); }}>
      <form onSubmit={submit} noValidate style={{ display: 'contents' }}>
        <header className="modal-head">
          <h2 id={titleId}>{title}</h2>
          <button type="button" className="btn btn-icon btn-sm" onClick={onClose} aria-label="Close" disabled={submitting}>✕</button>
        </header>
        <div className="modal-body">{open && children}</div>
        {onSubmit && (
          <footer className="modal-foot">
            <button type="button" className="btn" onClick={onClose} disabled={submitting}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Saving…' : submitLabel}
            </button>
          </footer>
        )}
      </form>
    </dialog>
  );
}
