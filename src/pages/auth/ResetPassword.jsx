import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AlertCircle } from 'lucide-react';
import { authApi } from '../../api/services';
import { Button, Field, PasswordInput, PasswordRules, passwordIsValid } from '../../components/ui';
import AuthLayout from './AuthLayout';

// Opened from the link in the reset email: /reset-password/:token
export default function ResetPassword() {
  const { token } = useParams();
  const navigate = useNavigate();
  const [pw, setPw] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!passwordIsValid(pw)) errs.pw = 'The password does not meet all the rules below';
    if (pw !== confirm) errs.confirm = 'The passwords do not match';
    setErrors(errs);
    setMessage('');
    if (Object.keys(errs).length) return;

    setBusy(true);
    try {
      await authApi.resetPassword(token, pw);
      navigate('/login', { replace: true, state: { notice: 'Password changed. Students and staff: sign in with your new password in the UPTMCares mobile app. Administrators and departments: sign in below.' } });
    } catch (err) {
      setMessage(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout title="Set a new password">
      <div>
        <h1 className="auth-title">Set a new password</h1>
        <p className="muted small" style={{ marginTop: 6 }}>Choose a password you haven't used for UPTMCares before.</p>
      </div>
      {message && (
        <div className="alert alert-error" role="alert">
          <AlertCircle size={18} aria-hidden />
          <span>
            {message} <Link to="/forgot-password">Request a new link</Link>.
          </span>
        </div>
      )}
      <form onSubmit={submit} noValidate className="stack">
        <Field label="New password" error={errors.pw}>
          {({ id, invalid }) => (
            <PasswordInput id={id} invalid={invalid} value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="new-password" />
          )}
        </Field>
        <PasswordRules value={pw} />
        <Field label="Confirm new password" error={errors.confirm}>
          {({ id, invalid }) => (
            <PasswordInput id={id} invalid={invalid} value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="new-password" />
          )}
        </Field>
        <Button type="submit" className="btn-primary btn-block" loading={busy}>Save new password</Button>
      </form>
      <Link to="/login" className="btn-link small">← Back to sign in</Link>
    </AuthLayout>
  );
}
