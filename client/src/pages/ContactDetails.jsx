import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import Avatar from '../components/Avatar';
import PageHeader from '../components/PageHeader';
import ConfirmDialog from '../components/ConfirmDialog';
import { useToast } from '../components/Toast';
import { CalendarIcon, ClockIcon, CopyIcon, EditIcon, MailIcon, PhoneIcon, TrashIcon } from '../components/Icons';
import { getContact, deleteContact, parseError } from '../api/contacts';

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
          <Avatar name={contact.name} size="xl" />
          <h2 className="profile-name">{contact.name}</h2>
          <p className="cell-muted">{contact.email || contact.phone}</p>
          <div className="profile-actions">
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
            </dl>
          </section>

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
