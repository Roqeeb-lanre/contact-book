import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import ContactForm from '../components/ContactForm';
import { useMyContacts } from '../hooks/useMyGroups';
import PageHeader from '../components/PageHeader';
import { useToast } from '../components/Toast';
import { createContact, parseError } from '../api/contacts';

export default function AddContact() {
  const navigate = useNavigate();
  const toast = useToast();
  const { groups: myGroups, contacts: myContacts } = useMyContacts();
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
    <>
      <PageHeader
        crumbs={[{ label: 'My contacts', to: '/contacts' }, { label: 'Add contact' }]}
        title="Add contact"
        subtitle="Save someone new to your contact book."
      />
      {error && <p className="alert">{error}</p>}
      <ContactForm onSubmit={handleSubmit} submitLabel="Save contact" cancelTo="/contacts" serverErrors={fieldErrors}
        groupSuggestions={myGroups} existingContacts={myContacts} />
    </>
  );
}
