import { useState } from 'react';
import { Link } from 'react-router-dom';
import Avatar from './Avatar';
import TextField from './TextField';
import { MailIcon, PhoneIcon, UserIcon } from './Icons';

const PHONE_RE = /^\+?[0-9\s\-()]{7,20}$/;
const EMAIL_RE = /^\S+@\S+\.\S+$/;

const validate = ({ name, phone, email }) => {
  const errors = {};
  if (!name.trim()) errors.name = 'Enter a name';
  if (!phone.trim()) errors.phone = 'Enter a phone number';
  else if (!PHONE_RE.test(phone.trim())) errors.phone = 'Use digits only, e.g. +234 801 234 5678';
  if (email.trim() && !EMAIL_RE.test(email.trim())) errors.email = 'Enter an email like name@example.com';
  return errors;
};

// Shared by Add and Edit pages
export default function ContactForm({ initialValues, onSubmit, submitLabel, cancelTo, serverErrors = {} }) {
  const [values, setValues] = useState({
    name: initialValues?.name || '',
    phone: initialValues?.phone || '',
    email: initialValues?.email || '',
  });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const allErrors = { ...serverErrors, ...errors };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setValues((v) => ({ ...v, [name]: value }));
    setErrors((err) => ({ ...err, [name]: undefined }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const found = validate(values);
    setErrors(found);
    if (Object.keys(found).length) return;
    setSubmitting(true);
    try {
      await onSubmit({ name: values.name.trim(), phone: values.phone.trim(), email: values.email.trim() });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form className="form-layout" onSubmit={handleSubmit} noValidate>
      <section className="panel form-panel">
        <div className="form-section">
          <div className="form-section-text">
            <h3 className="panel-title">Personal details</h3>
            <p className="cell-muted">The name shown in your contact list.</p>
          </div>
          <div className="form-fields">
            <TextField id="name" label="Full name" icon={UserIcon} placeholder="Ada Lovelace"
              value={values.name} onChange={handleChange} error={allErrors.name} autoComplete="off" />
          </div>
        </div>
        <div className="form-section">
          <div className="form-section-text">
            <h3 className="panel-title">Contact methods</h3>
            <p className="cell-muted">How you reach this person. Email is optional.</p>
          </div>
          <div className="form-fields">
            <TextField id="phone" label="Phone number" type="tel" icon={PhoneIcon} placeholder="+234 801 234 5678"
              value={values.phone} onChange={handleChange} error={allErrors.phone} autoComplete="off" />
            <TextField id="email" label="Email" hint="optional" type="email" icon={MailIcon} placeholder="ada@example.com"
              value={values.email} onChange={handleChange} error={allErrors.email} autoComplete="off" />
          </div>
        </div>
        <footer className="form-footer">
          <Link to={cancelTo} className="btn">Cancel</Link>
          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Saving...' : submitLabel}
          </button>
        </footer>
      </section>

      <aside className="panel preview-card" aria-label="Preview">
        <p className="preview-label">Preview</p>
        <Avatar name={values.name || '?'} size="lg" />
        <p className="preview-name">{values.name.trim() || 'New contact'}</p>
        <p className="cell-muted">{values.phone.trim() || 'No phone number yet'}</p>
        {values.email.trim() && <p className="cell-muted">{values.email.trim()}</p>}
      </aside>
    </form>
  );
}
