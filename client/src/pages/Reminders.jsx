import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import PageHeader from '../components/PageHeader';
import Avatar from '../components/Avatar';
import { useToast } from '../components/Toast';
import { notifyAgendaChanged, REPEATS } from '../components/RemindersPanel';
import {
  BellIcon, CakeIcon, CheckIcon, MessageIcon, PhoneIcon, RepeatIcon, SnoozeIcon, SparkIcon,
} from '../components/Icons';
import { getAgenda, updateReminder, addInteraction, snoozeFollowUp, parseError } from '../api/contacts';
import { dueLabel } from '../utils/dates';
import { whatsappLink } from '../utils/profile';

const first = (name) => name.split(' ')[0];
const wishLink = (b) => {
  const wa = whatsappLink(b.phone);
  const text = encodeURIComponent(`Happy birthday, ${first(b.name)}! Wishing you a wonderful year ahead.`);
  return wa ? `${wa}?text=${text}` : null;
};

const KIND_LABEL = { plan: 'Keep-in-touch plan', quiet: 'Gone quiet', favourite: 'Favourite', new: 'New contact' };

export default function Reminders() {
  const toast = useToast();
  const [agenda, setAgenda] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');

  const load = useCallback(() =>
    getAgenda()
      .then((a) => { setAgenda(a); setError(''); })
      .catch((err) => setError(parseError(err).message)), []);
  useEffect(() => { load(); }, [load]);

  const run = async (key, fn) => {
    setBusy(key);
    try {
      const msg = await fn();
      if (msg) toast(msg);
      await load();
      notifyAgendaChanged();
    } catch (err) {
      setError(parseError(err).message);
    } finally {
      setBusy('');
    }
  };

  const done = (r) => run(`r-${r._id}`, async () => (await updateReminder(r.contactId, r._id, { done: true })).message);
  const snooze = (r, days) => run(`r-${r._id}`, async () => (await updateReminder(r.contactId, r._id, { snoozeDays: days })).message);
  const logged = (s, type) => run(`s-${s.contactId}`, async () => {
    await addInteraction(s.contactId, { type });
    return `${type === 'call' ? 'Call' : 'Message'} with ${first(s.name)} logged`;
  });
  const later = (s) => run(`s-${s.contactId}`, async () => {
    await snoozeFollowUp(s.contactId, 14);
    return `${first(s.name)} hidden for 2 weeks`;
  });

  if (!agenda) return error ? <p className="alert">{error}</p> : <p className="cell-muted center">Loading your reminders…</p>;

  const { reminders, birthdays, suggestions, counts } = agenda;
  const sections = [
    { key: 'overdue', title: 'Overdue', items: reminders.filter((r) => r.status === 'overdue') },
    { key: 'today', title: 'Today', items: reminders.filter((r) => r.status === 'today') },
    { key: 'upcoming', title: 'Next 30 days', items: reminders.filter((r) => r.status === 'upcoming') },
  ].filter((s) => s.items.length);

  return (
    <>
      <PageHeader
        title="Reminders"
        subtitle="What's due, whose birthday is coming, and who you haven't been in touch with for a while."
      />
      {error && <p className="alert">{error}</p>}

      <section className="stats stats-4" aria-label="Summary">
        <div className="stat"><span className="stat-icon stat-rose"><BellIcon size={20} /></span><div><p className="stat-label">Overdue</p><p className="stat-value">{counts.overdue}</p></div></div>
        <div className="stat"><span className="stat-icon stat-blue"><CheckIcon size={20} /></span><div><p className="stat-label">Due today</p><p className="stat-value">{counts.today}</p></div></div>
        <div className="stat"><span className="stat-icon stat-green"><CakeIcon size={20} /></span><div><p className="stat-label">Birthdays (14 days)</p><p className="stat-value">{birthdays.length}</p></div></div>
        <div className="stat"><span className="stat-icon stat-amber"><SparkIcon size={20} /></span><div><p className="stat-label">People to reach out to</p><p className="stat-value">{counts.suggestions}</p></div></div>
      </section>

      <div className="agenda-grid">
        <div className="agenda-col">
          <section className="panel agenda-panel">
            <h2 className="panel-title"><BellIcon size={16} /> Your reminders</h2>
            {sections.length === 0 ? (
              <p className="cell-muted small">Nothing due in the next 30 days. Add a reminder from any contact's page.</p>
            ) : sections.map((sec) => (
              <div key={sec.key} className="agenda-section">
                <h3 className={`agenda-sub sub-${sec.key}`}>{sec.title}</h3>
                <ul className="agenda-list">
                  {sec.items.map((r) => (
                    <li key={r._id} className="agenda-item">
                      <button className="check-btn" onClick={() => done(r)} disabled={busy === `r-${r._id}`} aria-label={`Mark "${r.title}" as done`} title="Mark as done"><CheckIcon size={14} /></button>
                      <div className="agenda-text">
                        <p className="agenda-title">{r.title}</p>
                        <p className="small cell-muted">
                          <Link to={`/contacts/${r.contactId}`} className="text-link">{r.name}</Link> · {dueLabel(r.dueDate)}
                          {r.repeat !== 'none' && <span className="repeat-tag"><RepeatIcon size={12} /> {REPEATS.find((x) => x.value === r.repeat)?.label.toLowerCase()}</span>}
                        </p>
                      </div>
                      <div className="agenda-actions">
                        <button className="btn btn-sm" onClick={() => snooze(r, 1)} disabled={busy === `r-${r._id}`} title="Snooze until tomorrow"><SnoozeIcon size={14} /> 1 day</button>
                        <button className="btn btn-sm hide-phone" onClick={() => snooze(r, 7)} disabled={busy === `r-${r._id}`} title="Snooze for a week">1 week</button>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </section>

          <section className="panel agenda-panel">
            <h2 className="panel-title"><CakeIcon size={16} /> Birthdays coming up</h2>
            {birthdays.length === 0 ? (
              <p className="cell-muted small">No birthdays in the next two weeks.</p>
            ) : (
              <ul className="agenda-list">
                {birthdays.map((b) => (
                  <li key={b.contactId} className="agenda-item">
                    <Avatar name={b.name} photo={b.photo} size="sm" />
                    <div className="agenda-text">
                      <p className="agenda-title"><Link to={`/contacts/${b.contactId}`} className="text-link">{b.name}</Link></p>
                      <p className="small cell-muted">{b.days === 0 ? 'Today' : b.days === 1 ? 'Tomorrow' : `In ${b.days} days`} · turns {b.turns}</p>
                    </div>
                    <div className="agenda-actions">
                      {wishLink(b) && <a className="btn btn-sm" href={wishLink(b)} target="_blank" rel="noreferrer"><MessageIcon size={14} /> Send a wish</a>}
                      <a className="btn btn-sm hide-phone" href={`tel:${b.phone}`}><PhoneIcon size={14} /> Call</a>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <section className="panel agenda-panel">
          <h2 className="panel-title"><SparkIcon size={16} /> Follow-up suggestions</h2>
          <p className="cell-muted small agenda-intro">
            Based on your history, favourites and keep-in-touch plans. Log a call or message when you reach out and they'll move off this list.
          </p>
          {suggestions.length === 0 ? (
            <p className="cell-muted small">You're up to date with everyone. Set a “Keep in touch” plan on a contact to get suggestions here.</p>
          ) : (
            <ul className="agenda-list">
              {suggestions.map((s) => (
                <li key={s.contactId} className="agenda-item suggestion-item">
                  <Avatar name={s.name} photo={s.photo} size="sm" />
                  <div className="agenda-text">
                    <p className="agenda-title">
                      <Link to={`/contacts/${s.contactId}`} className="text-link">{s.name}</Link>
                      <span className={`kind kind-${s.kind}`}>{KIND_LABEL[s.kind]}</span>
                    </p>
                    <p className="small cell-muted">{s.message}</p>
                    <div className="agenda-actions">
                      <button className="btn btn-sm" onClick={() => logged(s, 'call')} disabled={busy === `s-${s.contactId}`}><PhoneIcon size={14} /> I called</button>
                      <button className="btn btn-sm" onClick={() => logged(s, 'message')} disabled={busy === `s-${s.contactId}`}><MessageIcon size={14} /> I messaged</button>
                      <button className="btn btn-sm btn-ghost" onClick={() => later(s)} disabled={busy === `s-${s.contactId}`}><SnoozeIcon size={14} /> Later</button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
