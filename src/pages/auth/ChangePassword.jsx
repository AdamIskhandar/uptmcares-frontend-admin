import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, KeyRound } from 'lucide-react';
import { authApi } from '../../api/services';
import { useAuth } from '../../context/AuthContext';
import { Button, Field, PasswordInput, PasswordRules, passwordIsValid } from '../../components/ui';
import AuthLayout from './AuthLayout';

// Shown after the first sign-in of an account created by the admin (mustChangePassword).
export default function ChangePassword() {
  const { user, setUser, updateToken, logout } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ current: '', pw: '', confirm: '' });
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!form.current) errs.current = 'Enter the temporary password you received';
    if (!passwordIsValid(form.pw)) errs.pw = 'The password does not meet all the rules below';
    if (form.pw !== form.confirm) errs.confirm = 'The passwords do not match';
    setErrors(errs);
    setMessage('');
    if (Object.keys(errs).length) return;

    setBusy(true);
    try {
      const res = await authApi.changePassword(form.current, form.pw);
      updateToken(res.data.token);
      setUser({ ...user, mustChangePassword: false });
      navigate('/', { replace: true });
    } catch (err) {
      setMessage(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout title="Set your password">
      <div className="empty-icon" style={{ background: 'var(--brand-soft)', color: 'var(--brand)', margin: 0 }}>
        <KeyRound size={24} aria-hidden />
      </div>
      <div>
        <h1 className="auth-title">Set your own password</h1>
        <p className="muted small" style={{ marginTop: 6, lineHeight: 1.6 }}>
          Welcome, {user?.name}. Your account was created with a temporary password. Choose a new one to continue.
        </p>
      </div>
      {message && (
        <div className="alert alert-error" role="alert">
          <AlertCircle size={18} aria-hidden />
          <span>{message}</span>
        </div>
      )}
      <form onSubmit={submit} noValidate className="stack">
        <Field label="Temporary password" error={errors.current}>
          {({ id, invalid }) => <PasswordInput id={id} invalid={invalid} value={form.current} onChange={set('current')} />}
        </Field>
        <Field label="New password" error={errors.pw}>
          {({ id, invalid }) => <PasswordInput id={id} invalid={invalid} value={form.pw} onChange={set('pw')} autoComplete="new-password" />}
        </Field>
        <PasswordRules value={form.pw} />
        <Field label="Confirm new password" error={errors.confirm}>
          {({ id, invalid }) => <PasswordInput id={id} invalid={invalid} value={form.confirm} onChange={set('confirm')} autoComplete="new-password" />}
        </Field>
        <Button type="submit" className="btn-primary btn-block" loading={busy}>Save and continue</Button>
      </form>
      <button type="button" className="btn-link small" onClick={() => { logout(); navigate('/login'); }}>Sign out</button>
    </AuthLayout>
  );
}
