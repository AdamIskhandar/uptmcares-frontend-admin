// "My team": the department's person in charge (PIC) adds and manages the staff of their own department:
// add, edit, reset password, deactivate, and open the complaints each person is handling.
// Each staff member signs in with their own account, claims complaints, and only they can update them.
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Hand, Info, Lock, Plus, UsersRound } from 'lucide-react';
import { teamApi } from '../api/services';
import useApi from '../hooks/useApi';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { PageHeader } from '../components/Layout';
import { Button, ConfirmDialog, EmptyState, ErrorState, Field, Loading, Modal } from '../components/ui';
import { formatDate, initials, plural, timeAgo } from '../utils/format';

export default function Team() {
  const { isPic, user: me } = useAuth();
  const toast = useToast();
  const [editing, setEditing] = useState(null); // {} = add new, member = edit
  const [resetting, setResetting] = useState(null);
  const [toggling, setToggling] = useState(null);
  const [busy, setBusy] = useState(false);
  const { data, loading, error, reload } = useApi(() => (isPic ? teamApi.list() : Promise.resolve({ data: null })), [isPic]);

  if (!isPic) {
    return (
      <>
        <PageHeader title="My team" />
        <div className="content">
          <div className="card">
            <EmptyState icon={Lock} title="Only the person in charge can manage the team">
              Ask your department's person in charge to add or remove staff accounts.
            </EmptyState>
          </div>
        </div>
      </>
    );
  }

  const resetPassword = async () => {
    setBusy(true);
    try {
      const res = await teamApi.resetPassword(resetting._id);
      toast(`${res.message}.`);
      setResetting(null);
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  const toggle = async () => {
    setBusy(true);
    try {
      const res = await teamApi.setStatus(toggling._id, !toggling.isActive);
      toast(`${res.message}.`);
      setToggling(null);
      reload(true);
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  const members = data?.members || [];

  return (
    <>
      <PageHeader title="My team" sub={data?.department?.name ? `${data.department.name} staff accounts` : 'Your department staff'}>
        <button type="button" className="btn btn-primary" onClick={() => setEditing({})}>
          <Plus size={18} aria-hidden /> Add staff
        </button>
      </PageHeader>
      <div className="content">
        <div className="alert alert-info">
          <Info size={18} aria-hidden />
          <span>
            You are the person in charge of {data?.department?.name || 'your department'}. Each staff member signs in with their own
            account and claims the complaints they will handle, so two people never work on the same one. You can give a complaint to
            someone else from its page.
          </span>
        </div>

        {loading && !data ? (
          <Loading />
        ) : error ? (
          <div className="card"><ErrorState error={error} onRetry={reload} /></div>
        ) : (
          <>
            <section className="stats" aria-label="Team summary">
              <div className="stat">
                <span className="stat-label">Active staff</span>
                <span className="stat-value">{members.filter((m) => m.isActive).length}</span>
              </div>
              <Link to="/complaints?handler=none" className={`stat${data.unclaimed ? ' warn' : ''}`}>
                <span className="stat-label">Open complaints not claimed</span>
                <span className="stat-value">{data.unclaimed}</span>
              </Link>
            </section>

            <section className="card">
              {members.length === 0 ? (
                <EmptyState icon={UsersRound} title="No staff yet" action={<button type="button" className="btn btn-primary" onClick={() => setEditing({})}>Add staff</button>} />
              ) : (
                <div className="table-wrap">
                  <table className="table">
                    <thead>
                      <tr>
                        <th scope="col">Staff member</th>
                        <th scope="col">Handling now</th>
                        <th scope="col">Status</th>
                        <th scope="col">Last sign-in</th>
                        <th scope="col"><span className="sr-only">Actions</span></th>
                      </tr>
                    </thead>
                    <tbody style={{ opacity: loading ? 0.5 : 1 }}>
                      {members.map((m) => (
                        <tr key={m._id}>
                          <td>
                            <div className="row" style={{ gap: 12, flexWrap: 'nowrap' }}>
                              <span className="avatar light" aria-hidden>{initials(m.name)}</span>
                              <div style={{ minWidth: 0 }}>
                                <div style={{ fontWeight: 600 }}>
                                  {m.name}
                                  {m._id === me._id && <span className="subtle"> (you)</span>}
                                  {m.isPic && <span className="pill pill-ok" style={{ marginLeft: 8 }}>Person in charge</span>}
                                </div>
                                <div className="cell-sub">{m.email}</div>
                              </div>
                            </div>
                          </td>
                          <td style={{ whiteSpace: 'nowrap' }}>
                            {m.openCount ? (
                              <Link to={complaintsOf(m)} className="btn-link" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 600 }}>
                                <Hand size={15} aria-hidden /> {plural(m.openCount, 'open complaint')}
                              </Link>
                            ) : (
                              <span className="subtle">None</span>
                            )}
                          </td>
                          <td>
                            {m.isActive ? <span className="pill pill-ok">Active</span> : <span className="pill pill-off">Deactivated</span>}
                            {m.mustChangePassword && m.isActive && <div className="cell-sub">Hasn't signed in yet</div>}
                          </td>
                          <td className="small" title={m.lastLoginAt ? formatDate(m.lastLoginAt) : ''}>
                            {m.lastLoginAt ? timeAgo(m.lastLoginAt) : <span className="subtle">Never</span>}
                          </td>
                          <td>
                            <div className="actions">
                              <Link to={complaintsOf(m)} className="btn-link">Complaints</Link>
                              <button type="button" className="btn-link" onClick={() => setEditing(m)}>Edit</button>
                              {m._id !== me._id && m.isActive && (
                                <button type="button" className="btn-link" onClick={() => setResetting(m)}>Reset password</button>
                              )}
                              {m._id !== me._id && (
                                <button type="button" className={`btn-link${m.isActive ? ' danger' : ''}`} onClick={() => setToggling(m)}>
                                  {m.isActive ? 'Deactivate' : 'Activate'}
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </>
        )}
      </div>

      {editing && (
        <StaffModal
          member={editing._id ? editing : null}
          isSelf={editing._id === me._id}
          deptName={data?.department?.name}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            reload(true);
          }}
        />
      )}
      {resetting && (
        <ConfirmDialog
          title={`Reset ${resetting.name}'s password?`}
          confirmLabel="Reset and email"
          loading={busy}
          onConfirm={resetPassword}
          onClose={() => setResetting(null)}
        >
          A new temporary password is emailed to {resetting.email}. Their old password stops working, and they choose a new one at their next sign-in.
        </ConfirmDialog>
      )}
      {toggling && (
        <ConfirmDialog
          title={`${toggling.isActive ? 'Deactivate' : 'Activate'} ${toggling.name}?`}
          confirmLabel={toggling.isActive ? 'Deactivate' : 'Activate'}
          danger={toggling.isActive}
          loading={busy}
          onConfirm={toggle}
          onClose={() => setToggling(null)}
        >
          {toggling.isActive
            ? `${toggling.name} will no longer be able to sign in.${toggling.openCount ? ` The ${plural(toggling.openCount, 'open complaint')} they are handling go back to the team to claim.` : ''} Their past work stays in the records.`
            : `${toggling.name} will be able to sign in again.`}
        </ConfirmDialog>
      )}
    </>
  );
}

// The complaints list filtered to one staff member (the status tabs there split open and finished ones)
const complaintsOf = (m) => `/complaints?${new URLSearchParams({ handler: m._id, staff: m.name })}`;

// Add a staff member, or edit one (name, email, phone)
function StaffModal({ member, isSelf, deptName, onClose, onSaved }) {
  const toast = useToast();
  const isNew = !member;
  const [form, setForm] = useState({ name: member?.name || '', email: member?.email || '', phone: member?.phone || '' });
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const save = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!form.name.trim()) errs.name = 'Enter their name';
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) errs.email = 'Enter a valid email address';
    setErrors(errs);
    setMessage('');
    if (Object.keys(errs).length) return;

    setBusy(true);
    try {
      const email = form.email.trim().toLowerCase();
      if (isNew) {
        await teamApi.add({ name: form.name.trim(), email, phone: form.phone.trim() || undefined });
        toast(`${form.name.trim()} added. A temporary password was emailed to ${email}.`);
      } else {
        const changes = { name: form.name.trim(), phone: form.phone.trim() };
        if (!isSelf) changes.email = email;
        await teamApi.update(member._id, changes);
        toast('Changes saved.');
      }
      onSaved();
    } catch (err) {
      setErrors(err.fieldErrors || {});
      if (!Object.keys(err.fieldErrors || {}).length) setMessage(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      title={isNew ? 'Add staff' : `Edit ${member.name}`}
      description={isNew ? `Creates a ${deptName || 'department'} account. They can claim and work on this department's complaints.` : undefined}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <Button type="submit" form="staff-form" loading={busy}>{isNew ? 'Add staff' : 'Save changes'}</Button>
        </>
      }
    >
      {message && <div className="alert alert-error" role="alert">{message}</div>}
      <form id="staff-form" onSubmit={save} noValidate className="stack">
        <Field label="Full name" error={errors.name}>
          <input className="input" value={form.name} onChange={set('name')} maxLength={100} placeholder="e.g. Ali bin Ahmad" />
        </Field>
        <Field
          label="Email"
          error={errors.email}
          hint={
            isSelf
              ? 'Your email makes you the person in charge, so only the administrator can change it.'
              : isNew
                ? 'A temporary password is emailed here. They change it at first sign-in.'
                : 'They sign in with this email.'
          }
        >
          <input className="input" type="email" value={form.email} onChange={set('email')} placeholder="ali@uptm.edu.my" disabled={isSelf} />
        </Field>
        <Field label="Phone" optional error={errors.phone}>
          <input className="input" type="tel" value={form.phone} onChange={set('phone')} placeholder="03-1234 5678" />
        </Field>
      </form>
    </Modal>
  );
}
