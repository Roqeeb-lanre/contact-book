import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import Avatar from '../components/Avatar';
import PageHeader from '../components/PageHeader';
import ConfirmDialog from '../components/ConfirmDialog';
import { useToast } from '../components/Toast';
import GroupChips from '../components/GroupChips';
import {
  CakeIcon, CalendarIcon, ClockIcon, CopyIcon, EditIcon, MailIcon, MapPinIcon, NoteIcon, PhoneIcon, StarIcon, TrashIcon,
} from '../components/Icons';
import { getContact, deleteContact, setFavorite, parseError } from '../api/contacts';
import { birthdayCountdown, formatBirthday, nextAge } from '../utils/birthday';

const formatDate = (d) =>
  new Date(d).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' });
const formatDateTime = (d) =>
  new Date(d).toLocaleString(undefined, { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });

export default function ContactDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const [contact, setContact] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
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

  return (
    <>
      <PageHeader
        crumbs={[{ label: 'My contacts', to: '/contacts' }, { label: contact.name }]}
        title="Contact details"
        actions={
          <>
            <button className="btn btn-danger" onClick={() => setConfirming(true)}><TrashIcon size={16} /> Delete</button>
            <Link to={`/contacts/${id}/edit`} className="btn btn-primary"><EditIcon size={16} /> Edit contact</Link>
          </>
        }
      />
      {error && <p className="alert">{error}</p>}

      <div className="details-grid">
        <section className="panel profile-card">
          <Avatar name={contact.name} photo={contact.photo} size="xl" />
          <h2 className="profile-name">{contact.name}</h2>
          <p className="cell-muted">{contact.email || contact.phone}</p>
          <GroupChips groups={contact.groups} max={5} />
          <div className="profile-actions">
            <button
              className={`btn btn-sm fav-btn ${contact.favorite ? 'on' : ''}`}
              onClick={toggleFavorite}
              aria-pressed={!!contact.favorite}
            >
              <StarIcon size={16} filled={!!contact.favorite} /> {contact.favorite ? 'Favourite' : 'Add to favourites'}
            </button>
            <a href={`tel:${contact.phone}`} className="btn btn-sm"><PhoneIcon size={16} /> Call</a>
            {contact.email && <a href={`mailto:${contact.email}`} className="btn btn-sm"><MailIcon size={16} /> Email</a>}
          </div>
        </section>

        <div className="details-side">
          <section className="panel">
            <h3 className="panel-title">Contact information</h3>
            <dl className="info">
              <div className="info-row">
                <span className="info-icon"><PhoneIcon size={18} /></span>
                <div><dt>Phone number</dt><dd>{contact.phone}</dd></div>
                <button className="icon-btn" onClick={() => copy('Phone number', contact.phone)} aria-label="Copy phone number" title="Copy">
                  <CopyIcon size={16} />
                </button>
              </div>
              <div className="info-row">
                <span className="info-icon"><MailIcon size={18} /></span>
                <div><dt>Email address</dt><dd>{contact.email || <span className="cell-empty">No email saved</span>}</dd></div>
                {contact.email && (
                  <button className="icon-btn" onClick={() => copy('Email', contact.email)} aria-label="Copy email" title="Copy">
                    <CopyIcon size={16} />
                  </button>
                )}
              </div>
              <div className="info-row">
                <span className="info-icon"><MapPinIcon size={18} /></span>
                <div><dt>Address</dt><dd>{contact.address || <span className="cell-empty">No address saved</span>}</dd></div>
                {contact.address && (
                  <button className="icon-btn" onClick={() => copy('Address', contact.address)} aria-label="Copy address" title="Copy">
                    <CopyIcon size={16} />
                  </button>
                )}
              </div>
              <div className="info-row">
                <span className="info-icon"><CakeIcon size={18} /></span>
                <div>
                  <dt>Birthday</dt>
                  <dd>
                    {contact.birthday ? (
                      <>
                        {formatBirthday(contact.birthday)}
                        <span className="birthday-note">
                          {birthdayCountdown(contact.birthday)}: turns {nextAge(contact.birthday)}
                        </span>
                      </>
                    ) : (
                      <span className="cell-empty">No birthday saved</span>
                    )}
                  </dd>
                </div>
              </div>
            </dl>
          </section>

          {contact.notes && (
            <section className="panel">
              <h3 className="panel-title"><NoteIcon size={16} /> Notes</h3>
              <p className="notes-text">{contact.notes}</p>
            </section>
          )}

          <section className="panel">
            <h3 className="panel-title">History</h3>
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
    </>
  );
}
