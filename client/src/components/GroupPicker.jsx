import { useState } from 'react';
import { toneFor } from './GroupChips';
import { CheckIcon, PlusIcon } from './Icons';

export const SUGGESTED_GROUPS = ['Family', 'Friends', 'Work', 'School', 'Church', 'Mosque', 'Business'];
const MAX = 5;

// Pick up to 5 groups: tap a suggestion, or type your own
export default function GroupPicker({ value = [], onChange, extraSuggestions = [] }) {
  const [custom, setCustom] = useState('');
  const [error, setError] = useState('');

  const has = (g) => value.some((v) => v.toLowerCase() === g.toLowerCase());
  const suggestions = [...SUGGESTED_GROUPS, ...extraSuggestions.filter((g) => !SUGGESTED_GROUPS.some((s) => s.toLowerCase() === g.toLowerCase()))];
  const options = [...suggestions, ...value.filter((g) => !suggestions.some((s) => s.toLowerCase() === g.toLowerCase()))];

  const toggle = (g) => {
    setError('');
    if (has(g)) onChange(value.filter((v) => v.toLowerCase() !== g.toLowerCase()));
    else if (value.length >= MAX) setError(`A contact can be in at most ${MAX} groups.`);
    else onChange([...value, g]);
  };

  const addCustom = () => {
    const name = custom.trim().replace(/\s+/g, ' ');
    if (!name) return;
    if (name.length > 20) return setError('Keep group names to 20 characters or fewer.');
    if (!has(name)) {
      if (value.length >= MAX) return setError(`A contact can be in at most ${MAX} groups.`);
      onChange([...value, name]);
    }
    setCustom('');
    setError('');
  };

  return (
    <div className="group-picker">
      <div className="group-options" role="group" aria-label="Groups">
        {options.map((g) => {
          const on = has(g);
          return (
            <button
              type="button"
              key={g}
              className={`group-option ${on ? `on chip-${toneFor(g)}` : ''}`}
              aria-pressed={on}
              onClick={() => toggle(g)}
            >
              {on && <CheckIcon size={14} />}
              {g}
            </button>
          );
        })}
      </div>
      <div className="group-custom">
        <input
          type="text"
          placeholder="Add your own group"
          value={custom}
          maxLength={20}
          onChange={(e) => setCustom(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              addCustom();
            }
          }}
          aria-label="New group name"
        />
        <button type="button" className="btn btn-sm" onClick={addCustom} disabled={!custom.trim()}>
          <PlusIcon size={14} /> Add
        </button>
      </div>
      {error && <p className="error-text">{error}</p>}
    </div>
  );
}
