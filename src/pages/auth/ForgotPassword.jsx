import { useState } from 'react';
import { Link } from 'react-router-dom';
import { MailCheck } from 'lucide-react';
import { authApi } from '../../api/services';
import { Button, Field } from '../../components/ui';
import AuthLayout from './AuthLayout';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(null); // { email, devToken }

  const submit = async (e) => {
    e?.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      setError('Enter a valid email address');
      return;
    }
    setError('');
    setBusy(true);
    try {
      const res = await authApi.forgotPassword(email.trim());
      // In development the backend also returns the token, so you can test without email
      setSent({ email: email.trim(), devToken: res.data?.resetToken });
    } catch (err) {
      setError(err.fieldErrors?.email || err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout title="Reset password">
      {!sent ? (
        <>
          <div>
            <h1 className="auth-title">Forgot your password?</h1>
            <p className="muted small" style={{ marginTop: 6 }}>
              Enter the email you sign in with. We will send you a link to set a new password. Reset links expire after 30 minutes.
            </p>
          </div>
          <form onSubmit={submit} noValidate className="stack">
            <Field label="Email" error={error}>
              <input className="input" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
            </Field>
            <Button type="submit" className="btn-primary btn-block" loading={busy}>Send reset link</Button>
          </form>
        </>
      ) : (
        <>
          <div className="empty-icon" style={{ background: 'var(--brand-soft)', color: 'var(--brand)' }}>
            <MailCheck size={24} aria-hidden />
          </div>
          <div>
            <h1 className="auth-title">Check your email</h1>
            <p className="muted small" style={{ marginTop: 6, lineHeight: 1.6 }}>
              If an account exists for <strong>{sent.email}</strong>, a reset link is on its way.
            </p>
          </div>
          {sent.devToken && (
            <div className="alert alert-info">
              <span>
                Development mode: no email server is set up, so you can{' '}
                <Link to={`/reset-password/${sent.devToken}`}>open the reset link here</Link>.
              </span>
            </div>
          )}
          <div className="row">
            <button type="button" className="btn btn-secondary" onClick={() => setSent(null)}>Use a different email</button>
            <Button className="btn-link" loading={busy} onClick={submit}>Send again</Button>
          </div>
        </>
      )}
      <Link to="/login" className="btn-link small">← Back to sign in</Link>
    </AuthLayout>
  );
}
