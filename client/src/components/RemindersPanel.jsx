import { useState } from 'react';
import { useToast } from './Toast';
import { BellIcon, CheckIcon, PlusIcon, RepeatIcon, SnoozeIcon, TrashIcon } from './Icons';
import { addReminder, deleteReminder, updateReminder, parseError } from '../api/contacts';
import { addDaysIso, daysUntilDay, dueLabel, localIso } from '../utils/dates';

export const REPEATS = [
  { value: 'none', label: "Doesn't repeat" },
  { value: 'weekly', label: 'Every week' },
  { value: 'monthly', label: 'Every month' },
  { value: 'yearly', label: 'Every year' },
];
export const notifyAgendaChanged = () => window.dispatchEvent(new Event('contactly:agenda'));

// Reminders for one contact, on their details page
export default function RemindersPanel({ contact, onChange }) {
  const toast = useToast();
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [showDone, setShowDone] = useState(false);

  const all = contact.reminders || [];
  const open = all.filter((r) => !r.done).sort((a, b) => String(a.dueDate).localeCompare(String(b.dueDate)));
  const done = all.filter((r) => r.done);

  const save = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) return setError('Write what to be reminded about');
    setSaving(true);
    setError('');
    try {
      onChange(await addReminder(contact._id, { title: form.title.trim(), dueDate: form.dueDate, repeat: form.repeat }));
      toast('Reminder added');
      setForm(null);
      notifyAgendaChanged();
    } catch (err) {
      setError(parseError(err).message);
    } finally {
      setSaving(false);
    }
    return undefined;
  };

  const act = async (r, change) => {
    setError('');
    try {
      const res = await updateReminder(contact._id, r._id, change);
      onChange(res.contact);
      toast(res.message);
      notifyAgendaChanged();
    } catch (err) {
      setError(parseError(err).message);
    }
  };
  const remove = async (r) => {
    try {
      onChange(await deleteReminder(contact._id, r._id));
      toast('Reminder deleted');
      notifyAgendaChanged();
    } catch (err) {
      setError(parseError(err).message);
    }
  };

  const quick = [`Call ${contact.name.split(' ')[0]}`, 'Send a message', 'Follow up', 'Send birthday wishes'];

  return (
    <section className="panel reminders-panel">
      <div className="panel-head">
        <h3 className="panel-title"><BellIcon size={16} /> Reminders</h3>
        {!form && (
          <button className="btn btn-sm" onClick={() => { setError(''); setForm({ title: '', dueDate: addDaysIso(1), repeat: 'none' }); }}>
            <PlusIcon size={15} /> Add reminder
          </button>
        )}
      </div>

      {form && (
        <form className="inline-form" onSubmit={save}>
          <label className="mini-field">
            <span>Remind me to</span>
            <input type="text" maxLength={100} autoFocus placeholder="e.g. Send the invoice" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          </label>
          <div className="quick-picks">
            {quick.map((q) => <button type="button" key={q} className="chip chip-pick" onClick={() => setForm({ ...form, title: q })}>{q}</button>)}
          </div>
          <div className="inline-form-row">
            <label className="mini-field">
              <span>On</span>
              <input type="date" value={form.dueDate} min={localIso()} required onChange={(e) => setForm({ ...form, dueDate: e.target.value })} />
            </label>
            <label className="mini-field">
              <span>Repeat</span>
              <select value={form.repeat} onChange={(e) => setForm({ ...form, repeat: e.target.value })}>
                {REPEATS.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
              </select>
            </label>
          </div>
          <div className="inline-form-actions">
            <button type="button" className="btn btn-sm" onClick={() => setForm(null)}>Cancel</button>
            <button type="submit" className="btn btn-sm btn-primary" disabled={saving}>{saving ? 'Saving…' : 'Save reminder'}</button>
          </div>
        </form>
      )}
      {error && <p className="error-text">{error}</p>}

      {open.length === 0 && !form ? (
        <p className="cell-muted small">No reminders. Add one to get a nudge on the right day.</p>
      ) : (
        <ul className="reminder-list">
          {open.map((r) => {
            const d = daysUntilDay(r.dueDate);
            return (
              <li key={r._id} className={`reminder ${d < 0 ? 'is-overdue' : d === 0 ? 'is-today' : ''}`}>
                <button className="check-btn" onClick={() => act(r, { done: true })} aria-label={`Mark "${r.title}" as done`} title="Mark as done">
                  <CheckIcon size={14} />
                </button>
                <div className="reminder-text">
                  <p>{r.title}</p>
                  <p className="small reminder-due">
                    {dueLabel(r.dueDate)}
                    {r.repeat && r.repeat !== 'none' && <span className="repeat-tag"><RepeatIcon size={12} /> {REPEATS.find((x) => x.value === r.repeat)?.label.toLowerCase()}</span>}
                  </p>
                </div>
                <button className="icon-btn" onClick={() => act(r, { snoozeDays: 1 })} aria-label="Snooze until tomorrow" title="Snooze 1 day"><SnoozeIcon size={15} /></button>
                <button className="icon-btn icon-btn-danger" onClick={() => remove(r)} aria-label="Delete reminder" title="Delete"><TrashIcon size={15} /></button>
              </li>
            );
          })}
        </ul>
      )}
      {done.length > 0 && (
        <>
          <button className="link-btn" onClick={() => setShowDone(!showDone)}>{showDone ? 'Hide' : 'Show'} {done.length} done</button>
          {showDone && (
            <ul className="reminder-list done-list-small">
              {done.map((r) => (
                <li key={r._id} className="reminder is-done">
                  <button className="check-btn on" onClick={() => act(r, { done: false })} aria-label={`Mark "${r.title}" as not done`} title="Undo"><CheckIcon size={14} /></button>
                  <div className="reminder-text"><p>{r.title}</p></div>
                  <button className="icon-btn icon-btn-danger" onClick={() => remove(r)} aria-label="Delete reminder" title="Delete"><TrashIcon size={15} /></button>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </section>
  );
}
