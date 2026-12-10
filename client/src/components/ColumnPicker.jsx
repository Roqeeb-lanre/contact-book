import { useEffect, useRef, useState } from 'react';
import { ColumnsIcon } from './Icons';

export const COLUMN_OPTIONS = [
  { key: 'phone', label: 'Phone' },
  { key: 'email', label: 'Email' },
  { key: 'added', label: 'Date added' },
  { key: 'lastContact', label: 'Last contact' },
  { key: 'birthday', label: 'Birthday' },
  { key: 'city', label: 'City' },
  { key: 'company', label: 'Company' },
];
export const DEFAULT_COLUMNS = ['phone', 'email', 'added'];
const KEY = 'contactly_columns';

// Remembers which columns this person likes to see (in this browser)
export function useColumns() {
  const [columns, setColumns] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY));
      if (Array.isArray(saved)) return saved.filter((k) => COLUMN_OPTIONS.some((o) => o.key === k));
    } catch { /* use the default */ }
    return DEFAULT_COLUMNS;
  });
  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(columns)); } catch { /* private mode */ }
  }, [columns]);
  return [columns, setColumns];
}

export default function ColumnPicker({ columns, onChange }) {
  const [open, setOpen] = useState(false);
  const box = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const close = (e) => { if (!box.current?.contains(e.target)) setOpen(false); };
    const key = (e) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', key);
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', key); };
  }, [open]);

  const toggle = (k) => {
    const next = columns.includes(k) ? columns.filter((c) => c !== k) : [...columns, k];
    onChange(COLUMN_OPTIONS.map((o) => o.key).filter((key) => next.includes(key)));
  };

  return (
    <div className="column-picker" ref={box}>
      <button type="button" className="btn btn-sm" aria-expanded={open} aria-haspopup="true" onClick={() => setOpen(!open)}>
        <ColumnsIcon size={15} /> Columns
      </button>
      {open && (
        <div className="menu" role="menu">
          <p className="menu-title">Show in the list</p>
          {COLUMN_OPTIONS.map((o) => (
            <label key={o.key} className="menu-check">
              <input type="checkbox" checked={columns.includes(o.key)} onChange={() => toggle(o.key)} />
              {o.label}
            </label>
          ))}
          <button type="button" className="link-btn" onClick={() => onChange(DEFAULT_COLUMNS)}>Reset to default</button>
        </div>
      )}
    </div>
  );
}
