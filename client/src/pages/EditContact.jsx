import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import ContactForm from '../components/ContactForm';
import { useToast } from '../components/Toast';
import { BackIcon } from '../components/Icons';
import { getContact, updateContact, parseError } from '../api/contacts';

export default function EditContact() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const [contact, setContact] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  useEffect(() => {
    getContact(id)
      .then(setContact)
      .catch((err) => setError(parseError(err).message))
      .finally(() => setLoading(false));
  }, [id]);

  const handleSubmit = async (data) => {
    try {
      const updated = await updateContact(id, data);
      toast(`Changes to ${updated.name} saved`);
      navigate(`/contacts/${id}`);
    } catch (err) {
      const { message, fieldErrors } = parseError(err);
      setError(message);
      setFieldErrors(fieldErrors);
    }
  };

  if (loading) return <p className="muted center">Loading contact...</p>;

  if (!contact)
    return (
      <div className="empty">
        <h2>Contact not found</h2>
        <p>{error === 'Contact not found' ? 'It may have been deleted.' : error}</p>
        <Link to="/" className="btn">Back to contacts</Link>
      </div>
    );

  return (
    <section className="narrow">
      <Link to={`/contacts/${id}`} className="back-link"><BackIcon size={18} /> {contact.name}</Link>
      <h1 className="display">Edit contact</h1>
      {error && <p className="alert">{error}</p>}
      <ContactForm
        initialValues={contact}
        onSubmit={handleSubmit}
        submitLabel="Save changes"
        cancelTo={`/contacts/${id}`}
        serverErrors={fieldErrors}
      />
    </section>
  );
}
