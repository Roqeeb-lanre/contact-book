import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import Avatar from '../components/Avatar';
import PageHeader from '../components/PageHeader';
import ConfirmDialog from '../components/ConfirmDialog';
import QrShareDialog from '../components/QrShareDialog';
import HistoryPanel from '../components/HistoryPanel';
import RemindersPanel from '../components/RemindersPanel';
import { useToast } from '../components/Toast';
import { useAuth } from '../context/AuthContext';
import GroupChips from '../components/GroupChips';
import {
  CakeIcon, CalendarIcon, ClockIcon, CopyIcon, EditIcon, LinkIcon, MailIcon, MapPinIcon, MessageIcon, NoteIcon, PhoneIcon,
  QrIcon, RepeatIcon, SparkIcon, StarIcon, TagIcon, TrashIcon,
} from '../components/Icons';
import { getContact, deleteContact, setFavorite, bulkAddGroups, parseError } from '../api/contacts';
import { birthdayCountdown, formatBirthday, nextAge } from '../utils/birthday';
import { agoLabel, followUpLabel } from '../utils/dates';
import { linkFor, whatsappLink } from '../utils/profile';
import { suggestGroups } from '../utils/categorize';

const formatDate = (d) =>
  new Date(d).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' });
const formatDateTime = (d) =>
  new Date(d).toLocaleString(undefined, { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });

export default function ContactDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { user } = useAuth();
  const [contact, setContact] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [sharing, setSharing] = useState(false);

  useEffect(() => {
    setLoading(true);
    getContact(id)
      .then(setContact)
      .catch((err) => setError(parseError(err).message))
      .finally(() => setLoading(false));
  }, [id]);

  const copy = async (label, value) => {
    try {
      await navigator.clipboard.writeText(value);
      toast(`${label} copied`);
    } catch {
      toast(`Couldn't copy ${label.toLowerCase()}`);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await deleteContact(id);
      toast(`${contact.name} deleted`);
      navigate('/contacts');
    } catch (err) {
      setError(parseError(err).message);
      setDeleting(false);
      setConfirming(false);
    }
  };
  const cancel = useCallback(() => setConfirming(false), []);
  const closeShare = useCallback(() => setSharing(false), []);

  const toggleFavorite = async () => {
    const next = !contact.favorite;
    setContact((c) => ({ ...c, favorite: next }));
    try {
      await setFavorite(id, next);
      toast(next ? 'Added to favourites' : 'Removed from favourites');
    } catch (err) {
      setContact((c) => ({ ...c, favorite: !next }));
      setError(parseError(err).message);
    }
  };

  const acceptGroup = async (group) => {
    try {
      await bulkAddGroups([{ id, add: [group] }]);
      setContact((c) => ({ ...c, groups: [...(c.groups || []), group] }));
      toast(`Added to ${group}`);
    } catch (err) {
      setError(parseError(err).message);
    }
  };

  if (loading) return <p className="cell-muted center">Loading contact...</p>;

  if (!contact)
    return (
      <div className="panel empty">
        <h2>Contact not found</h2>
        <p>{error === 'Contact not found' ? 'It may have been deleted.' : error}</p>
        <Link to="/contacts" className="btn">Back to contacts</Link>
      </div>
    );

  const edited = contact.updatedAt !== contact.createdAt;
  const suggestions = suggestGroups(contact, { userName: user?.name });
  const wa = whatsappLink(contact.phone);
  const fields = contact.customFields || [];

  return (
    <>
      <PageHeader
        crumbs={[{ label: 'My contacts', to: '/contacts' }, { label: contact.name }]}
        title="Contact details"
        actions={
          <>
            <button className="btn btn-danger" onClick={() => setConfirming(true)}><TrashIcon size={16} /> Delete</button>
            <button className="btn" onClick={() => setSharing(true)}><QrIcon size={16} /> Share</button>
            <Link to={`/contacts/${id}/edit`} className="btn btn-primary"><EditIcon size={16} /> Edit contact</Link>
          </>
        }
      />
      {error && <p className="alert">{error}</p>}

      <div className="details-grid">
        <div className="details-main">
          <section className={`panel profile-card ${contact.profileColor ? `cover-${contact.profileColor}` : 'cover-default'}`}>
            <div className="profile-cover" aria-hidden="true" />
            <Avatar name={contact.name} photo={contact.photo} size="xl" />
            <h2 className="profile-name">{contact.name}</h2>
            {(() => {
              const title = fields.find((f) => /^(job title|title|role)$/i.test(f.label));
              const company = fields.find((f) => /^(company|organi[sz]ation)$/i.test(f.label));
              return title || company ? (
                <p className="profile-role">{[title?.value, company?.value].filter(Boolean).join(' at ')}</p>
              ) : (
                <p className="cell-muted">{contact.email || contact.phone}</p>
              );
            })()}
            <GroupChips groups={contact.groups} max={5} />
            <div className="profile-actions">
              <button className={`btn btn-sm fav-btn ${contact.favorite ? 'on' : ''}`} onClick={toggleFavorite} aria-pressed={!!contact.favorite}>
                <StarIcon size={16} filled={!!contact.favorite} /> {contact.favorite ? 'Favourite' : 'Add to favourites'}
              </button>
              <a href={`tel:${contact.phone}`} className="btn btn-sm"><PhoneIcon size={16} /> Call</a>
              {wa && <a href={wa} target="_blank" rel="noreferrer" className="btn btn-sm"><MessageIcon size={16} /> WhatsApp</a>}
              {contact.email && <a href={`mailto:${contact.email}`} className="btn btn-sm"><MailIcon size={16} /> Email</a>}
            </div>
            <dl className="profile-facts">
              <div><dt>Last contact</dt><dd>{contact.lastContactedAt ? agoLabel(contact.lastContactedAt) : 'Not logged'}</dd></div>
              <div><dt>Keep in touch</dt><dd><RepeatIcon size={13} /> {followUpLabel(contact.followUpEvery || 0)}</dd></div>
            </dl>
          </section>

          {suggestions.length > 0 && (
            <section className="panel suggest-card">
              <h3 className="panel-title"><SparkIcon size={16} /> Suggested groups</h3>
              <ul>
                {suggestions.map((s) => (
                  <li key={s.group}>
                    <span><strong>{s.group}</strong> <span className="cell-muted small">{s.reason}</span></span>
                    <button className="btn btn-sm" onClick={() => acceptGroup(s.group)}>Add</button>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        <div className="details-side">
          <section className="panel">
            <h3 className="panel-title">Contact information</h3>
            <dl className="info">
              <div className="info-row">
                <span className="info-icon"><PhoneIcon size={18} /></span>
                <div><dt>Phone number</dt><dd>{contact.phone}</dd></div>
                <button className="icon-btn" onClick={() => copy('Phone number', contact.phone)} aria-label="Copy phone number" title="Copy"><CopyIcon size={16} /></button>
              </div>
              <div className="info-row">
                <span className="info-icon"><MailIcon size={18} /></span>
                <div><dt>Email address</dt><dd>{contact.email || <span className="cell-empty">No email saved</span>}</dd></div>
                {contact.email && <button className="icon-btn" onClick={() => copy('Email', contact.email)} aria-label="Copy email" title="Copy"><CopyIcon size={16} /></button>}
              </div>
              <div className="info-row">
                <span className="info-icon"><MapPinIcon size={18} /></span>
                <div><dt>Address</dt><dd>{contact.address || <span className="cell-empty">No address saved</span>}</dd></div>
                {contact.address && <button className="icon-btn" onClick={() => copy('Address', contact.address)} aria-label="Copy address" title="Copy"><CopyIcon size={16} /></button>}
              </div>
              <div className="info-row">
                <span className="info-icon"><CakeIcon size={18} /></span>
                <div>
                  <dt>Birthday</dt>
                  <dd>
                    {contact.birthday ? (
                      <>
                        {formatBirthday(contact.birthday)}
                        <span className="birthday-note">{birthdayCountdown(contact.birthday)}: turns {nextAge(contact.birthday)}</span>
                      </>
                    ) : <span className="cell-empty">No birthday saved</span>}
                  </dd>
                </div>
              </div>
              {fields.map((f) => {
                const href = linkFor(f);
                return (
                  <div className="info-row" key={f.label}>
                    <span className="info-icon">{href ? <LinkIcon size={18} /> : <TagIcon size={18} />}</span>
                    <div>
                      <dt>{f.label}</dt>
                      <dd>{href ? <a href={href} target={href.startsWith('http') ? '_blank' : undefined} rel="noreferrer" className="text-link">{f.value}</a> : f.value}</dd>
                    </div>
                    <button className="icon-btn" onClick={() => copy(f.label, f.value)} aria-label={`Copy ${f.label}`} title="Copy"><CopyIcon size={16} /></button>
                  </div>
                );
              })}
            </dl>
          </section>

          <RemindersPanel contact={contact} onChange={setContact} />
          <HistoryPanel contact={contact} onChange={setContact} />

          {contact.notes && (
            <section className="panel">
              <h3 className="panel-title"><NoteIcon size={16} /> Notes</h3>
              <p className="notes-text">{contact.notes}</p>
            </section>
          )}

          <section className="panel">
            <h3 className="panel-title">Record</h3>
            <dl className="info">
              <div className="info-row">
                <span className="info-icon"><CalendarIcon size={18} /></span>
                <div><dt>Added</dt><dd>{formatDate(contact.createdAt)}</dd></div>
              </div>
              <div className="info-row">
                <span className="info-icon"><ClockIcon size={18} /></span>
                <div><dt>Last updated</dt><dd>{edited ? formatDateTime(contact.updatedAt) : 'Not edited yet'}</dd></div>
              </div>
            </dl>
          </section>
        </div>
      </div>

      <ConfirmDialog open={confirming} name={contact.name} busy={deleting} onConfirm={handleDelete} onCancel={cancel} />
      <QrShareDialog contact={contact} open={sharing} onClose={closeShare} />
    </>
  );
}
