import { useState } from 'react';
import { Link } from 'react-router-dom';
import Avatar from './Avatar';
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
      await onSubmit({
        name: values.name.trim(),
        phone: values.phone.trim(),
        email: values.email.trim(),
      });
    } finally {
      setSubmitting(false);
    }
  };

  const field = (name, label, Icon, type, placeholder, hint) => (
    <div className={`field ${allErrors[name] ? 'has-error' : ''}`}>
      <label htmlFor={name}>
        {label} {hint && <span className="hint">{hint}</span>}
      </label>
      <div className="input-wrap">
        <Icon size={18} className="input-icon" />
        <input
          id={name}
          name={name}
          type={type}
          placeholder={placeholder}
          value={values[name]}
          onChange={handleChange}
          aria-invalid={!!allErrors[name]}
          autoComplete="off"
        />
      </div>
      {allErrors[name] && <p className="error-text">{allErrors[name]}</p>}
    </div>
  );

  return (
    <form className="form-card" onSubmit={handleSubmit} noValidate>
      <div className="form-preview">
        <Avatar name={values.name || '?'} size="lg" />
        <div>
          <p className="preview-name">{values.name.trim() || 'New contact'}</p>
          <p className="preview-sub">{values.phone.trim() || 'No phone number yet'}</p>
        </div>
      </div>
      <div className="form-body">
        {field('name', 'Full name', UserIcon, 'text', 'Ada Lovelace')}
        {field('phone', 'Phone number', PhoneIcon, 'tel', '+234 801 234 5678')}
        {field('email', 'Email', MailIcon, 'email', 'ada@example.com', 'optional')}
        <div className="form-actions">
          <Link to={cancelTo} className="btn">Cancel</Link>
          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Saving...' : submitLabel}
          </button>
        </div>
      </div>
    </form>
  );
}
