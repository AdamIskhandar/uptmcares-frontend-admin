import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { Button, Field, PasswordInput } from '../../components/ui';
import AuthLayout from './AuthLayout';

export default function Login() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to="/" replace />;

  const submit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!form.email.trim()) errs.email = 'Enter your email';
    if (!form.password) errs.password = 'Enter your password';
    setErrors(errs);
    setMessage('');
    if (Object.keys(errs).length) return;

    setBusy(true);
    try {
      const u = await login(form.email.trim(), form.password);
      const back = location.state?.from?.pathname;
      navigate(u.mustChangePassword ? '/change-password' : back || '/', { replace: true });
    } catch (err) {
      setMessage(err.message);
      setErrors(err.fieldErrors || {});
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout title="Sign in">
      <div className="stack" style={{ gap: 10 }}>
        <span className="eyebrow">Admin &amp; department portal</span>
        <h1 className="auth-title">Welcome back</h1>
        <p className="muted small">Sign in with the account given to you by the system administrator.</p>
      </div>

      {location.state?.notice && <div className="alert alert-success">{location.state.notice}</div>}
      {message && (
        <div className="alert alert-error" role="alert">
          <AlertCircle size={18} aria-hidden />
          <span>{message}</span>
        </div>
      )}

      <form onSubmit={submit} noValidate className="stack">
        <Field label="Email" error={errors.email}>
          <input
            className="input"
            type="email"
            autoComplete="username"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            placeholder="name@uptm.edu.my"
          />
        </Field>
        <Field label="Password" error={errors.password}>
          {({ id, invalid }) => (
            <PasswordInput id={id} invalid={invalid} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
          )}
        </Field>
        <div style={{ textAlign: 'right', marginTop: -6 }}>
          <Link to="/forgot-password" className="btn-link small">Forgot password?</Link>
        </div>
        <Button type="submit" className="btn-primary btn-block" loading={busy}>Sign in</Button>
      </form>

      <p className="subtle small" style={{ lineHeight: 1.6, textAlign: 'center' }}>
        Administrators and departments share this sign-in. You&apos;ll see the pages for your role.
      </p>
    </AuthLayout>
  );
}
