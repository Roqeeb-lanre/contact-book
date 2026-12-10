import { useState } from 'react';
import { Link } from 'react-router-dom';
import Avatar from './Avatar';
import TextField from './TextField';
import PhotoPicker from './PhotoPicker';
import GroupPicker from './GroupPicker';
import GroupChips from './GroupChips';
import { CakeIcon, MailIcon, MapPinIcon, PhoneIcon, StarIcon, UserIcon } from './Icons';
import { birthdayInputValue } from '../utils/birthday';

const PHONE_RE = /^\+?[0-9\s\-()]{7,20}$/;
const EMAIL_RE = /^\S+@\S+\.\S+$/;
const todayIso = () => new Date().toISOString().slice(0, 10);

const validate = ({ name, phone, email, birthday, notes }) => {
  const errors = {};
  if (!name.trim()) errors.name = 'Enter a name';
  if (!phone.trim()) errors.phone = 'Enter a phone number';
  else if (!PHONE_RE.test(phone.trim())) errors.phone = 'Use digits only, e.g. +234 801 234 5678';
  if (email.trim() && !EMAIL_RE.test(email.trim())) errors.email = 'Enter an email like name@example.com';
  if (birthday && birthday > todayIso()) errors.birthday = "A birthday can't be in the future";
  if (notes.length > 1000) errors.notes = 'Keep notes under 1000 characters';
  return errors;
};

// Shared by Add and Edit pages
export default function ContactForm({ initialValues, onSubmit, submitLabel, cancelTo, serverErrors = {}, groupSuggestions = [] }) {
  const [values, setValues] = useState({
    name: initialValues?.name || '',
    phone: initialValues?.phone || '',
    email: initialValues?.email || '',
    address: initialValues?.address || '',
    notes: initialValues?.notes || '',
    birthday: birthdayInputValue(initialValues?.birthday),
    photo: initialValues?.photo || '',
    groups: initialValues?.groups || [],
    favorite: initialValues?.favorite || false,
  });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const allErrors = { ...serverErrors, ...errors };

  const set = (name, value) => {
    setValues((v) => ({ ...v, [name]: value }));
    setErrors((err) => ({ ...err, [name]: undefined }));
  };
  const handleChange = (e) => set(e.target.name, e.target.value);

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
        address: values.address.trim(),
        notes: values.notes.trim(),
        birthday: values.birthday,
        photo: values.photo,
        groups: values.groups,
        favorite: values.favorite,
      });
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
            <p className="cell-muted">The name and photo shown in your contact list.</p>
          </div>
          <div className="form-fields">
            <PhotoPicker name={values.name} value={values.photo} onChange={(v) => set('photo', v)} />
            <TextField id="name" label="Full name" icon={UserIcon} placeholder="Ada Lovelace"
              value={values.name} onChange={handleChange} error={allErrors.name} autoComplete="off" />
            <TextField id="birthday" label="Birthday" hint="optional" type="date" icon={CakeIcon}
              value={values.birthday} max={todayIso()} onChange={handleChange} error={allErrors.birthday} />
          </div>
        </div>

        <div className="form-section">
          <div className="form-section-text">
            <h3 className="panel-title">Contact methods</h3>
            <p className="cell-muted">How you reach this person. Only the phone number is required.</p>
          </div>
          <div className="form-fields">
            <TextField id="phone" label="Phone number" type="tel" icon={PhoneIcon} placeholder="+234 801 234 5678"
              value={values.phone} onChange={handleChange} error={allErrors.phone} autoComplete="off" />
            <TextField id="email" label="Email" hint="optional" type="email" icon={MailIcon} placeholder="ada@example.com"
              value={values.email} onChange={handleChange} error={allErrors.email} autoComplete="off" />
            <TextField id="address" label="Address" hint="optional" icon={MapPinIcon} placeholder="12 Allen Avenue, Ikeja, Lagos"
              value={values.address} onChange={handleChange} error={allErrors.address} maxLength={200} autoComplete="off" />
          </div>
        </div>

        <div className="form-section">
          <div className="form-section-text">
            <h3 className="panel-title">Organise</h3>
            <p className="cell-muted">Star people you contact often, and sort them into groups.</p>
          </div>
          <div className="form-fields">
            <label className="favorite-toggle">
              <input type="checkbox" checked={values.favorite} onChange={(e) => set('favorite', e.target.checked)} />
              <StarIcon size={18} filled={values.favorite} />
              <span>Add to favourites</span>
            </label>
            <div className="field">
              <span className="field-label">Groups <span className="hint">up to 5</span></span>
              <GroupPicker value={values.groups} onChange={(g) => set('groups', g)} extraSuggestions={groupSuggestions} />
              {allErrors.groups && <p className="error-text">{allErrors.groups}</p>}
            </div>
          </div>
        </div>

        <div className="form-section">
          <div className="form-section-text">
            <h3 className="panel-title">Notes</h3>
            <p className="cell-muted">Anything you want to remember about them.</p>
          </div>
          <div className="form-fields">
            <div className={`field ${allErrors.notes ? 'has-error' : ''}`}>
              <label htmlFor="notes">Notes <span className="hint">optional</span></label>
              <textarea id="notes" name="notes" rows={4} maxLength={1000} placeholder="e.g. Met at the tech meetup in Yaba"
                value={values.notes} onChange={handleChange} aria-invalid={!!allErrors.notes} />
              <p className="char-count">{values.notes.length} / 1000</p>
              {allErrors.notes && <p className="error-text">{allErrors.notes}</p>}
            </div>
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
        <Avatar name={values.name || '?'} photo={values.photo} size="lg" />
        <p className="preview-name">
          {values.name.trim() || 'New contact'}
          {values.favorite && <StarIcon size={16} filled className="star-on" />}
        </p>
        <p className="cell-muted">{values.phone.trim() || 'No phone number yet'}</p>
        {values.email.trim() && <p className="cell-muted">{values.email.trim()}</p>}
        <GroupChips groups={values.groups} max={5} />
      </aside>
    </form>
  );
}
