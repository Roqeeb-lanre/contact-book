import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import PageHeader from '../components/PageHeader';
import Avatar from '../components/Avatar';
import GroupChips, { toneFor } from '../components/GroupChips';
import { useToast } from '../components/Toast';
import { useAuth } from '../context/AuthContext';
import { CheckIcon, SparkIcon } from '../components/Icons';
import { getContacts, bulkAddGroups, parseError } from '../api/contacts';
import { suggestForAll } from '../utils/categorize';

// Intelligent categorisation: suggested groups for every contact, applied in one click
export default function Organise() {
  const toast = useToast();
  const { user } = useAuth();
  const [contacts, setContacts] = useState(null);
  const [chosen, setChosen] = useState(new Set()); // "contactId|Group"
  const [only, setOnly] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const load = () =>
    getContacts()
      .then(setContacts)
      .catch((err) => { setError(parseError(err).message); setContacts([]); });
  useEffect(() => { load(); }, []);

  const rows = useMemo(() => (contacts ? suggestForAll(contacts, { userName: user.name }) : []), [contacts, user.name]);
  useEffect(() => {
    setChosen(new Set(rows.flatMap((r) => r.suggestions.map((s) => `${r.contact._id}|${s.group}`))));
  }, [rows]);

  const groupCounts = useMemo(() => {
    const counts = {};
    rows.forEach((r) => r.suggestions.forEach((s) => { counts[s.group] = (counts[s.group] || 0) + 1; }));
    return Object.entries(counts).sort((a, b) => b[1] - a[1]);
  }, [rows]);

  const visible = only ? rows.filter((r) => r.suggestions.some((s) => s.group === only)) : rows;
  const toggle = (key) => setChosen((set) => { const n = new Set(set); if (n.has(key)) n.delete(key); else n.add(key); return n; });

  const apply = async () => {
    const byContact = {};
    chosen.forEach((key) => {
      const [id, group] = key.split('|');
      (byContact[id] = byContact[id] || []).push(group);
    });
    const updates = Object.entries(byContact).map(([id, add]) => ({ id, add }));
    if (!updates.length) return;
    setSaving(true);
    setError('');
    try {
      const res = await bulkAddGroups(updates);
      toast(res.message);
      await load();
    } catch (err) {
      setError(parseError(err).message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <PageHeader
        crumbs={[{ label: 'My contacts', to: '/contacts' }, { label: 'Sort into groups' }]}
        title="Sort into groups"
        subtitle="Contactly reads your notes, email addresses, extra details and surnames, and suggests a group for each contact. Untick anything that's wrong."
      />
      {error && <p className="alert">{error}</p>}
      {contacts === null ? (
        <p className="cell-muted center">Reading your contacts…</p>
      ) : rows.length === 0 ? (
        <section className="panel empty">
          <span className="empty-icon"><CheckIcon size={26} /></span>
          <h2>Nothing to sort</h2>
          <p>There are no new group suggestions. Add notes like “colleague from the bank” or “choir member” and Contactly will suggest groups.</p>
          <Link to="/contacts" className="btn">Back to contacts</Link>
        </section>
      ) : (
        <section className="panel">
          <div className="toolbar organise-bar">
            <div className="views" role="group" aria-label="Show suggestions for">
              <button className={!only ? 'active' : ''} onClick={() => setOnly('')}>All ({rows.length})</button>
              {groupCounts.map(([g, n]) => (
                <button key={g} className={only === g ? `active chip-${toneFor(g)}` : ''} onClick={() => setOnly(only === g ? '' : g)}>{g} ({n})</button>
              ))}
            </div>
            <button className="btn btn-primary" onClick={apply} disabled={saving || chosen.size === 0}>
              <SparkIcon size={16} /> {saving ? 'Saving…' : `Apply ${chosen.size} ${chosen.size === 1 ? 'suggestion' : 'suggestions'}`}
            </button>
          </div>
          <ul className="organise-list">
            {visible.map(({ contact, suggestions }) => (
              <li key={contact._id} className="organise-row">
                <Link to={`/contacts/${contact._id}`} className="cell-name">
                  <Avatar name={contact.name} photo={contact.photo} size="sm" />
                  <span className="cell-name-text">
                    <span>{contact.name}</span>
                    <GroupChips groups={contact.groups} max={3} />
                  </span>
                </Link>
                <div className="organise-suggestions">
                  {suggestions.map((s) => {
                    const key = `${contact._id}|${s.group}`;
                    return (
                      <label key={key} className={`suggestion ${chosen.has(key) ? 'on' : ''}`}>
                        <input type="checkbox" checked={chosen.has(key)} onChange={() => toggle(key)} />
                        <span className={`chip chip-${toneFor(s.group)}`}>+ {s.group}</span>
                        <span className="cell-muted small">{s.reason}</span>
                      </label>
                    );
                  })}
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
