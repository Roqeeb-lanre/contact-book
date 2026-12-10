import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import PageHeader from '../components/PageHeader';
import Avatar from '../components/Avatar';
import GroupChips from '../components/GroupChips';
import { useToast } from '../components/Toast';
import { CheckIcon, MergeIcon, XIcon } from '../components/Icons';
import { getDuplicates, mergeContacts, dismissDuplicates, parseError } from '../api/contacts';
import { shortDate } from '../utils/dates';

const CONFIDENCE = {
  high: { label: 'Very likely', className: 'conf-high' },
  medium: { label: 'Likely', className: 'conf-medium' },
  low: { label: 'Possible', className: 'conf-low' },
};

const filledCount = (c) => ['email', 'photo', 'address', 'birthday', 'notes'].filter((f) => c[f]).length + ((c.groups || []).length ? 1 : 0);

function DuplicateGroup({ group, onDone }) {
  const toast = useToast();
  const [keep, setKeep] = useState(String(group.keepId));
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const conf = CONFIDENCE[group.confidence];
  const keeper = group.contacts.find((c) => c._id === keep);

  const merge = async () => {
    setBusy('merge');
    setError('');
    try {
      const res = await mergeContacts(keep, group.contacts.filter((c) => c._id !== keep).map((c) => c._id));
      toast(res.message);
      onDone(res.contact);
    } catch (err) {
      setError(parseError(err).message);
      setBusy('');
    }
  };
  const dismiss = async () => {
    setBusy('dismiss');
    setError('');
    try {
      await dismissDuplicates(group.contacts.map((c) => c._id));
      toast('Marked as different people');
      onDone(null);
    } catch (err) {
      setError(parseError(err).message);
      setBusy('');
    }
  };

  return (
    <section className="panel dup-group">
      <header className="dup-head">
        <span className={`conf ${conf.className}`}>{conf.label}</span>
        <span className="cell-muted small">{group.reasons.join(' · ')}</span>
      </header>
      <fieldset className="dup-options">
        <legend className="sr-only">Choose the contact to keep</legend>
        {group.contacts.map((c) => (
          <label key={c._id} className={`dup-option ${keep === c._id ? 'on' : ''}`}>
            <input type="radio" name={`keep-${group.keepId}`} checked={keep === c._id} onChange={() => setKeep(c._id)} />
            <Avatar name={c.name} photo={c.photo} size="md" />
            <span className="dup-info">
              <span className="dup-name">
                {c.name}
                {keep === c._id && <span className="keep-tag"><CheckIcon size={12} /> Keep</span>}
              </span>
              <span className="cell-muted small">{c.phone}{c.email ? ` · ${c.email}` : ''}</span>
              <span className="cell-muted small">
                Added {shortDate(c.createdAt)} · {filledCount(c)} of 6 details{c.historyCount ? ` · ${c.historyCount} in history` : ''}
              </span>
              <GroupChips groups={c.groups} max={3} />
            </span>
            <Link to={`/contacts/${c._id}`} className="link-btn small" onClick={(e) => e.stopPropagation()}>View</Link>
          </label>
        ))}
      </fieldset>
      <p className="cell-muted small dup-explain">
        Merging keeps <strong>{keeper?.name}</strong> and fills in anything it's missing from the others. Groups, extra details, history and
        reminders are combined, and a different phone number is kept as “Other phone”. The others are then removed.
      </p>
      {error && <p className="error-text">{error}</p>}
      <div className="dup-actions">
        <button className="btn btn-sm" onClick={dismiss} disabled={!!busy}><XIcon size={15} /> {busy === 'dismiss' ? 'Saving…' : 'Not the same person'}</button>
        <button className="btn btn-sm btn-primary" onClick={merge} disabled={!!busy}>
          <MergeIcon size={15} /> {busy === 'merge' ? 'Merging…' : `Merge ${group.contacts.length} into one`}
        </button>
      </div>
    </section>
  );
}

export default function Duplicates() {
  const [groups, setGroups] = useState(null);
  const [error, setError] = useState('');
  const [merged, setMerged] = useState(0);

  useEffect(() => {
    getDuplicates()
      .then((r) => setGroups(r.groups))
      .catch((err) => { setError(parseError(err).message); setGroups([]); });
  }, []);

  const done = (key) => (result) => {
    if (result) setMerged((n) => n + 1);
    setGroups((list) => list.filter((g) => String(g.keepId) !== key));
  };

  return (
    <>
      <PageHeader
        crumbs={[{ label: 'My contacts', to: '/contacts' }, { label: 'Duplicates' }]}
        title="Duplicate contacts"
        subtitle="Contacts that look like the same person: the same number or email, the same name, or a name with a small typo."
      />
      {error && <p className="alert">{error}</p>}
      {groups === null ? (
        <p className="cell-muted center">Looking for duplicates…</p>
      ) : groups.length === 0 ? (
        <section className="panel empty">
          <span className="empty-icon"><CheckIcon size={26} /></span>
          <h2>{merged ? `Done. ${merged} ${merged === 1 ? 'group' : 'groups'} merged.` : 'No duplicates found'}</h2>
          <p>Every contact in your book is a different person. New duplicates show up here automatically.</p>
          <Link to="/contacts" className="btn">Back to contacts</Link>
        </section>
      ) : (
        <>
          <p className="cell-muted small list-count">{groups.length} {groups.length === 1 ? 'group' : 'groups'} to review. The most complete contact is picked to keep; you can change it.</p>
          <div className="dup-list">
            {groups.map((g) => <DuplicateGroup key={String(g.keepId)} group={g} onDone={done(String(g.keepId))} />)}
          </div>
        </>
      )}
    </>
  );
}
