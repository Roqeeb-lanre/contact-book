import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import AuthLayout from '../components/AuthLayout';
import TextField from '../components/TextField';
import { LockIcon, MailIcon } from '../components/Icons';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/Toast';
import { parseError } from '../api/client';

export default function Login() {
  const { login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [values, setValues] = useState({ email: '', password: '' });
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
    if (!values.email.trim()) found.email = 'Enter your email';
    if (!values.password) found.password = 'Enter your password';
    setErrors(found);
    if (Object.keys(found).length) return;

    setBusy(true);
    try {
      const user = await login({ email: values.email.trim(), password: values.password });
      toast(`Welcome back, ${user.name.split(' ')[0]}`);
      navigate(location.state?.from || '/contacts', { replace: true });
    } catch (err) {
      const { message, fieldErrors } = parseError(err);
      setMessage(message);
      setErrors(fieldErrors);
      setBusy(false);
    }
  };

  return (
    <AuthLayout
      title="Log in"
      subtitle="Open your contact book."
      footer={<>New here? <Link to="/register">Create an account</Link></>}
    >
      {message && <p className="alert">{message}</p>}
      <form onSubmit={onSubmit} noValidate>
        <TextField id="email" label="Email" type="email" icon={MailIcon} placeholder="you@example.com"
          autoComplete="email" value={values.email} onChange={onChange} error={errors.email} />
        <TextField id="password" label="Password" type="password" icon={LockIcon} placeholder="Your password"
          autoComplete="current-password" value={values.password} onChange={onChange} error={errors.password} />
        <button type="submit" className="btn btn-primary btn-block" disabled={busy}>
          {busy ? 'Logging in...' : 'Log in'}
        </button>
      </form>
    </AuthLayout>
  );
}
