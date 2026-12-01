import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import Avatar, { colorFor } from '../components/Avatar';
import ConfirmDialog from '../components/ConfirmDialog';
import { useToast } from '../components/Toast';
import { BackIcon, CalendarIcon, CopyIcon, EditIcon, MailIcon, PhoneIcon, TrashIcon } from '../components/Icons';
import { getContact, deleteContact, parseError } from '../api/contacts';

const formatDate = (d) =>
  new Date(d).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' });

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
      navigate('/');
    } catch (err) {
      setError(parseError(err).message);
      setDeleting(false);
      setConfirming(false);
    }
  };

  const cancel = useCallback(() => setConfirming(false), []);

  if (loading) return <p className="muted center">Loading contact...</p>;

  if (!contact)
    return (
      <div className="empty">
        <h2>Contact not found</h2>
        <p>{error === 'Contact not found' ? 'It may have been deleted.' : error}</p>
        <Link to="/" className="btn">Back to contacts</Link>
      </div>
    );

  const { fg } = colorFor(contact.name);

  return (
    <section className="details-wrap">
      <Link to="/" className="back-link"><BackIcon size={18} /> All contacts</Link>
      {error && <p className="alert">{error}</p>}

      <article className="profile">
        <div className="profile-banner" style={{ background: fg }} />
        <div className="profile-head">
          <Avatar name={contact.name} size="xl" />
          <h1 className="display">{contact.name}</h1>
          <div className="quick-actions">
            <a href={`tel:${contact.phone}`} className="quick"><PhoneIcon /> <span>Call</span></a>
            {contact.email && <a href={`mailto:${contact.email}`} className="quick"><MailIcon /> <span>Email</span></a>}
            <Link to={`/contacts/${id}/edit`} className="quick"><EditIcon /> <span>Edit</span></Link>
            <button className="quick quick-danger" onClick={() => setConfirming(true)}><TrashIcon /> <span>Delete</span></button>
          </div>
        </div>

        <dl className="info">
          <div className="info-row">
            <PhoneIcon className="info-icon" />
            <div>
              <dt>Phone</dt>
              <dd>{contact.phone}</dd>
            </div>
            <button className="icon-btn" onClick={() => copy('Phone number', contact.phone)} aria-label="Copy phone number" title="Copy">
              <CopyIcon size={17} />
            </button>
          </div>
          <div className="info-row">
            <MailIcon className="info-icon" />
            <div>
              <dt>Email</dt>
              <dd>{contact.email || <span className="muted">No email saved</span>}</dd>
            </div>
            {contact.email && (
              <button className="icon-btn" onClick={() => copy('Email', contact.email)} aria-label="Copy email" title="Copy">
                <CopyIcon size={17} />
              </button>
            )}
          </div>
          <div className="info-row">
            <CalendarIcon className="info-icon" />
            <div>
              <dt>Added</dt>
              <dd>
                {formatDate(contact.createdAt)}
                {contact.updatedAt !== contact.createdAt && (
                  <span className="muted"> · edited {formatDate(contact.updatedAt)}</span>
                )}
              </dd>
            </div>
          </div>
        </dl>
      </article>

      <ConfirmDialog open={confirming} name={contact.name} busy={deleting} onConfirm={handleDelete} onCancel={cancel} />
    </section>
  );
}
