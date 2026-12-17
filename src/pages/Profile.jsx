import { useState } from 'react';
import { authApi } from '../api/services';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { PageHeader } from '../components/Layout';
import { Button, Field, PasswordInput, PasswordRules, passwordIsValid } from '../components/ui';
import { ROLE_LABELS } from '../utils/constants';
import { formatDate, initials } from '../utils/format';

export default function Profile() {
  const { user } = useAuth();
  return (
    <>
      <PageHeader title="My profile" sub="Your account details, password and notification settings" />
      <div className="content">
        <div className="grid-2" style={{ alignItems: 'start' }}>
          <div className="stack" style={{ gap: 24 }}>
            <ProfileForm key={user._id} />
            <EmailPrefs />
          </div>
          <PasswordForm />
        </div>
      </div>
    </>
  );
}

function ProfileForm() {
  const { user, setUser } = useAuth();
  const toast = useToast();
  const [form, setForm] = useState({ name: user.name || '', phone: user.phone || '' });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const dirty = form.name !== (user.name || '') || form.phone !== (user.phone || '');

  const save = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      setErrors({ name: 'Display name cannot be empty' });
      return;
    }
    setErrors({});
    setBusy(true);
    try {
      const res = await authApi.updateMe({ name: form.name.trim(), phone: form.phone.trim() });
      setUser(res.data);
      toast('Profile saved.');
    } catch (err) {
      setErrors(err.fieldErrors || {});
      if (!Object.keys(err.fieldErrors || {}).length) toast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  const roleLine = user.role === 'department' ? `${ROLE_LABELS.department} · ${user.department?.name || ''}` : ROLE_LABELS[user.role];

  return (
    <section className="card" aria-labelledby="pi">
      <div className="card-head"><h2 id="pi">Profile information</h2></div>
      <form className="card-pad stack" onSubmit={save} noValidate>
        <div className="row" style={{ gap: 14 }}>
          <span className="avatar lg" aria-hidden>{initials(user.name)}</span>
          <div>
            <div style={{ fontWeight: 700 }}>{user.name}</div>
            <div className="small muted">{roleLine} · Member since {formatDate(user.createdAt)}</div>
          </div>
        </div>
        <Field label="Display name" error={errors.name}>
          <input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} maxLength={100} />
        </Field>
        <Field label="Email" hint="Only an administrator can change a sign-in email.">
          <input className="input" value={user.email} disabled readOnly />
        </Field>
        <Field label="Phone number" optional error={errors.phone}>
          <input className="input" type="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
        </Field>
        <div>
          <Button type="submit" loading={busy} disabled={!dirty}>Save profile</Button>
        </div>
      </form>
    </section>
  );
}

function EmailPrefs() {
  const { user, setUser } = useAuth();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const on = user.notificationPrefs?.email !== false;

  const toggle = async () => {
    setBusy(true);
    try {
      const res = await authApi.updateMe({ notificationPrefs: { email: !on } });
      setUser(res.data);
      toast(!on ? 'Email notifications turned on.' : 'Email notifications turned off.');
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="card card-pad stack" aria-labelledby="ep" style={{ gap: 12 }}>
      <h2 id="ep" className="section-title">Email notifications</h2>
      <label className="check">
        <input type="checkbox" checked={on} disabled={busy} onChange={toggle} />
        <span>
          Send me an email as well as the in-app notification
          <span className="small muted" style={{ display: 'block', marginTop: 2 }}>
            For new complaints, assignments, status changes and feedback.
          </span>
        </span>
      </label>
    </section>
  );
}

function PasswordForm() {
  const { updateToken } = useAuth();
  const toast = useToast();
  const [form, setForm] = useState({ current: '', pw: '', confirm: '' });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const save = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!form.current) errs.current = 'Enter your current password';
    if (!passwordIsValid(form.pw)) errs.pw = 'The new password does not meet all the rules below';
    if (form.pw !== form.confirm) errs.confirm = 'The passwords do not match';
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setBusy(true);
    try {
      const res = await authApi.changePassword(form.current, form.pw);
      updateToken(res.data.token);
      setForm({ current: '', pw: '', confirm: '' });
      toast('Password updated.');
    } catch (err) {
      setErrors(
        err.message === 'Current password is incorrect'
          ? { current: err.message }
          : { pw: err.fieldErrors?.newPassword || err.message }
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="card" aria-labelledby="cp">
      <div className="card-head"><h2 id="cp">Change password</h2></div>
      <form className="card-pad stack" onSubmit={save} noValidate>
        <Field label="Current password" error={errors.current}>
          {({ id, invalid }) => <PasswordInput id={id} invalid={invalid} value={form.current} onChange={set('current')} />}
        </Field>
        <Field label="New password" error={errors.pw}>
          {({ id, invalid }) => <PasswordInput id={id} invalid={invalid} value={form.pw} onChange={set('pw')} autoComplete="new-password" />}
        </Field>
        <PasswordRules value={form.pw} />
        <Field label="Confirm new password" error={errors.confirm}>
          {({ id, invalid }) => <PasswordInput id={id} invalid={invalid} value={form.confirm} onChange={set('confirm')} autoComplete="new-password" />}
        </Field>
        <div>
          <Button type="submit" loading={busy}>Update password</Button>
        </div>
      </form>
    </section>
  );
}
