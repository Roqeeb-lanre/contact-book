import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AuthLayout from '../components/AuthLayout';
import TextField from '../components/TextField';
import { LockIcon, MailIcon, UserIcon } from '../components/Icons';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/Toast';
import { parseError } from '../api/client';

const EMAIL_RE = /^\S+@\S+\.\S+$/;

export default function Register() {
  const { register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [values, setValues] = useState({ name: '', email: '', password: '', confirm: '' });
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  const onChange = (e) => {
    setValues((v) => ({ ...v, [e.target.name]: e.target.value }));
    setErrors((er) => ({ ...er, [e.target.name]: undefined }));
    setMessage('');
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    const found = {};
    if (!values.name.trim()) found.name = 'Enter your name';
    if (!values.email.trim()) found.email = 'Enter your email';
    else if (!EMAIL_RE.test(values.email.trim())) found.email = 'Enter an email like name@example.com';
    if (values.password.length < 6) found.password = 'Use at least 6 characters';
    if (values.confirm !== values.password) found.confirm = "Passwords don't match";
    setErrors(found);
    if (Object.keys(found).length) return;

    setBusy(true);
    try {
      const user = await register({
        name: values.name.trim(),
        email: values.email.trim(),
        password: values.password,
      });
      toast(`Account created. Welcome, ${user.name.split(' ')[0]}`);
      navigate('/contacts', { replace: true });
    } catch (err) {
      const { message, fieldErrors } = parseError(err);
      setMessage(Object.keys(fieldErrors).length ? '' : message);
      setErrors(fieldErrors);
      setBusy(false);
    }
  };

  return (
    <AuthLayout
      title="Create account"
      subtitle="Start your own private contact book."
      footer={<>Already have an account? <Link to="/login">Log in</Link></>}
    >
      {message && <p className="alert">{message}</p>}
      <form onSubmit={onSubmit} noValidate>
        <TextField id="name" label="Your name" icon={UserIcon} placeholder="Roqeeb Ojetola"
          autoComplete="name" value={values.name} onChange={onChange} error={errors.name} />
        <TextField id="email" label="Email" type="email" icon={MailIcon} placeholder="you@example.com"
          autoComplete="email" value={values.email} onChange={onChange} error={errors.email} />
        <TextField id="password" label="Password" hint="at least 6 characters" type="password" icon={LockIcon}
          autoComplete="new-password" value={values.password} onChange={onChange} error={errors.password} />
        <TextField id="confirm" label="Confirm password" type="password" icon={LockIcon}
          autoComplete="new-password" value={values.confirm} onChange={onChange} error={errors.confirm} />
        <button type="submit" className="btn btn-primary btn-block" disabled={busy}>
          {busy ? 'Creating account...' : 'Create account'}
        </button>
      </form>
    </AuthLayout>
  );
}
