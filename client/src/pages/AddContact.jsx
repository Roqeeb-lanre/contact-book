import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import ContactForm from '../components/ContactForm';
import { useToast } from '../components/Toast';
import { BackIcon } from '../components/Icons';
import { createContact, parseError } from '../api/contacts';

export default function AddContact() {
  const navigate = useNavigate();
  const toast = useToast();
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  const handleSubmit = async (data) => {
    try {
      const created = await createContact(data);
      toast(`${created.name} saved`);
      navigate(`/contacts/${created._id}`);
    } catch (err) {
      const { message, fieldErrors } = parseError(err);
      setError(message);
      setFieldErrors(fieldErrors);
    }
  };

  return (
    <section className="narrow">
      <Link to="/" className="back-link"><BackIcon size={18} /> All contacts</Link>
      <h1 className="display">Add contact</h1>
      {error && <p className="alert">{error}</p>}
      <ContactForm onSubmit={handleSubmit} submitLabel="Save contact" cancelTo="/" serverErrors={fieldErrors} />
    </section>
  );
}
