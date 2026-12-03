import { useEffect, useRef } from 'react';
import { TrashIcon } from './Icons';

export default function ConfirmDialog({ open, name, onConfirm, onCancel, busy }) {
  const cancelRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    cancelRef.current?.focus();
    const onKey = (e) => e.key === 'Escape' && onCancel();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onCancel]);

  if (!open) return null;

  return (
    <div className="overlay" onClick={onCancel}>
      <div
        className="dialog"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="dialog-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="dialog-icon"><TrashIcon size={20} /></div>
        <h2 id="dialog-title">Delete {name}?</h2>
        <p>Their phone number and email will be removed from your contact book. This can't be undone.</p>
        <div className="dialog-actions">
          <button ref={cancelRef} className="btn" onClick={onCancel} disabled={busy}>
            Keep contact
          </button>
          <button className="btn btn-danger-solid" onClick={onConfirm} disabled={busy}>
            {busy ? 'Deleting...' : 'Delete contact'}
          </button>
        </div>
      </div>
    </div>
  );
}
