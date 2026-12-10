import { useEffect, useRef } from 'react';
import { XIcon } from './Icons';

// A centred dialog box. Closes with Escape, the X button, or a click outside it.
export default function Modal({ open, title, onClose, children, wide = false }) {
  const box = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const before = document.activeElement;
    box.current?.focus();
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      before?.focus?.();
    };
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="overlay" onClick={onClose}>
      <div
        ref={box}
        tabIndex={-1}
        className={`dialog modal ${wide ? 'modal-wide' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-head">
          <h2 id="modal-title">{title}</h2>
          <button className="icon-btn" onClick={onClose} aria-label="Close"><XIcon size={18} /></button>
        </div>
        {children}
      </div>
    </div>
  );
}
