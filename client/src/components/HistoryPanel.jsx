import { useState } from 'react';
import { useToast } from './Toast';
import { HistoryIcon, MailIcon, MessageIcon, NoteIcon, PhoneIcon, TrashIcon, UsersIcon } from './Icons';
import { addInteraction, deleteInteraction, parseError } from '../api/contacts';
import { agoLabel, localIso, shortDate } from '../utils/dates';

export const INTERACTION_TYPES = [
  { value: 'call', label: 'Call', past: 'Called', icon: PhoneIcon },
  { value: 'message', label: 'Message', past: 'Messaged', icon: MessageIcon },
  { value: 'meeting', label: 'Meeting', past: 'Met up', icon: UsersIcon },
  { value: 'email', label: 'Email', past: 'Emailed', icon: MailIcon },
  { value: 'note', label: 'Note', past: 'Note', icon: NoteIcon },
];
const typeOf = (v) => INTERACTION_TYPES.find((t) => t.value === v) || INTERACTION_TYPES[4];

// Relationship history: a timeline of calls, messages and meetings with this contact
export default function HistoryPanel({ contact, onChange }) {
  const toast = useToast();
  const [form, setForm] = useState(null); // { type, date, note } while logging
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [showAll, setShowAll] = useState(false);

  const history = contact.interactions || [];
  const shown = showAll ? history : history.slice(0, 6);

  const start = (type) => {
    setError('');
    setForm({ type, date: localIso(), note: '' });
  };

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const updated = await addInteraction(contact._id, { type: form.type, date: form.date, note: form.note.trim() });
      onChange(updated);
      toast(`${typeOf(form.type).label} logged`);
      setForm(null);
    } catch (err) {
      setError(parseError(err).message);
    } finally {
      setSaving(false);
    }
  };

  const remove = async (entry) => {
    try {
      onChange(await deleteInteraction(contact._id, entry._id));
      toast('History entry removed');
    } catch (err) {
      setError(parseError(err).message);
    }
  };

  return (
    <section className="panel history-panel">
      <div className="panel-head">
        <h3 className="panel-title"><HistoryIcon size={16} /> Relationship history</h3>
        <span className="cell-muted small">
          {contact.lastContactedAt ? `Last contact: ${agoLabel(contact.lastContactedAt).toLowerCase()}` : 'Nothing logged yet'}
        </span>
      </div>

      <div className="log-buttons" role="group" aria-label="Log an interaction">
        {INTERACTION_TYPES.map(({ value, label, icon: Icon }) => (
          <button key={value} type="button" className={`btn btn-sm ${form?.type === value ? 'active' : ''}`} onClick={() => start(value)}>
            <Icon size={15} /> {label}
          </button>
        ))}
      </div>

      {form && (
        <form className="inline-form" onSubmit={save}>
          <div className="inline-form-row">
            <label className="mini-field">
              <span>What</span>
              <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
                {INTERACTION_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
              </select>
            </label>
            <label className="mini-field">
              <span>When</span>
              <input type="date" value={form.date} max={localIso()} required onChange={(e) => setForm({ ...form, date: e.target.value })} />
            </label>
          </div>
          <label className="mini-field">
            <span>Note <em>optional</em></span>
            <input type="text" maxLength={300} placeholder="e.g. Talked about the wedding plans" value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} />
          </label>
          <div className="inline-form-actions">
            <button type="button" className="btn btn-sm" onClick={() => setForm(null)}>Cancel</button>
            <button type="submit" className="btn btn-sm btn-primary" disabled={saving}>{saving ? 'Saving…' : `Log ${typeOf(form.type).label.toLowerCase()}`}</button>
          </div>
        </form>
      )}
      {error && <p className="error-text">{error}</p>}

      {history.length === 0 ? (
        !form && <p className="cell-muted small history-empty">Log calls, messages and meetings to see your history with {contact.name.split(' ')[0]} here, and get reminded when it's time to reach out.</p>
      ) : (
        <ol className="timeline">
          {shown.map((entry) => {
            const t = typeOf(entry.type);
            const Icon = t.icon;
            return (
              <li key={entry._id} className="timeline-item">
                <span className={`timeline-icon t-${entry.type}`}><Icon size={14} /></span>
                <div className="timeline-text">
                  <p><strong>{t.past}</strong>{entry.note ? ` · ${entry.note}` : ''}</p>
                  <p className="cell-muted small" title={shortDate(entry.date)}>{agoLabel(entry.date)}</p>
                </div>
                <button className="icon-btn icon-btn-danger" onClick={() => remove(entry)} aria-label="Remove this entry" title="Remove">
                  <TrashIcon size={14} />
                </button>
              </li>
            );
          })}
        </ol>
      )}
      {history.length > 6 && (
        <button className="link-btn" onClick={() => setShowAll(!showAll)}>{showAll ? 'Show less' : `Show all ${history.length}`}</button>
      )}
    </section>
  );
}
