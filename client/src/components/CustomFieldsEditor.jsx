import { PlusIcon, XIcon } from './Icons';
import { FIELD_SUGGESTIONS } from '../utils/profile';

const MAX = 10;

// Lets the user add their own fields to a contact, like "Company: Paystack" or "Instagram: @chioma"
export default function CustomFieldsEditor({ value, onChange, error }) {
  const used = new Set(value.map((f) => f.label.trim().toLowerCase()));
  const update = (i, key, text) => onChange(value.map((f, j) => (j === i ? { ...f, [key]: text } : f)));
  const add = (label = '') => value.length < MAX && onChange([...value, { label, value: '' }]);
  const remove = (i) => onChange(value.filter((_, j) => j !== i));

  return (
    <div className="field custom-fields">
      <span className="field-label">Extra details <span className="hint">up to {MAX}</span></span>
      {value.map((f, i) => (
        // eslint-disable-next-line react/no-array-index-key
        <div className="cf-row" key={i}>
          <input
            className="cf-label"
            list="cf-label-options"
            placeholder="Field name"
            aria-label="Field name"
            maxLength={30}
            value={f.label}
            onChange={(e) => update(i, 'label', e.target.value)}
          />
          <input
            className="cf-value"
            placeholder="Value"
            aria-label={`${f.label || 'Field'} value`}
            maxLength={200}
            value={f.value}
            onChange={(e) => update(i, 'value', e.target.value)}
          />
          <button type="button" className="icon-btn" onClick={() => remove(i)} aria-label={`Remove ${f.label || 'field'}`}><XIcon size={15} /></button>
        </div>
      ))}
      <datalist id="cf-label-options">
        {FIELD_SUGGESTIONS.map((s) => <option key={s} value={s} />)}
      </datalist>
      {value.length < MAX && (
        <div className="quick-picks">
          {FIELD_SUGGESTIONS.filter((s) => !used.has(s.toLowerCase())).slice(0, 6).map((s) => (
            <button type="button" key={s} className="chip chip-pick" onClick={() => add(s)}><PlusIcon size={11} /> {s}</button>
          ))}
          <button type="button" className="chip chip-pick" onClick={() => add('')}><PlusIcon size={11} /> Custom field</button>
        </div>
      )}
      {error && <p className="error-text">{error}</p>}
    </div>
  );
}
