// "My team": the department's person in charge (PIC) adds and manages the staff of their own department.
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
  const [adding, setAdding] = useState(false);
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
        <button type="button" className="btn btn-primary" onClick={() => setAdding(true)}>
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
                <EmptyState icon={UsersRound} title="No staff yet" action={<button type="button" className="btn btn-primary" onClick={() => setAdding(true)}>Add staff</button>} />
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
                          <td>
                            {m.openCount ? (
                              <span className="row" style={{ gap: 6 }}><Hand size={15} aria-hidden /> {plural(m.openCount, 'open complaint')}</span>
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

      {adding && (
        <AddStaffModal
          deptName={data?.department?.name}
          onClose={() => setAdding(false)}
          onSaved={() => {
            setAdding(false);
            reload(true);
          }}
        />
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

function AddStaffModal({ deptName, onClose, onSaved }) {
  const toast = useToast();
  const [form, setForm] = useState({ name: '', email: '', phone: '' });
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
      await teamApi.add({ name: form.name.trim(), email, phone: form.phone.trim() || undefined });
      toast(`${form.name.trim()} added. A temporary password was emailed to ${email}.`);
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
      title="Add staff"
      description={`Creates a ${deptName || 'department'} account. They can claim and work on this department's complaints.`}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <Button type="submit" form="staff-form" loading={busy}>Add staff</Button>
        </>
      }
    >
      {message && <div className="alert alert-error" role="alert">{message}</div>}
      <form id="staff-form" onSubmit={save} noValidate className="stack">
        <Field label="Full name" error={errors.name}>
          <input className="input" value={form.name} onChange={set('name')} maxLength={100} placeholder="e.g. Ali bin Ahmad" />
        </Field>
        <Field label="Email" error={errors.email} hint="A temporary password is emailed here. They change it at first sign-in.">
          <input className="input" type="email" value={form.email} onChange={set('email')} placeholder="ali@uptm.edu.my" />
        </Field>
        <Field label="Phone" optional error={errors.phone}>
          <input className="input" type="tel" value={form.phone} onChange={set('phone')} placeholder="03-1234 5678" />
        </Field>
      </form>
    </Modal>
  );
}
