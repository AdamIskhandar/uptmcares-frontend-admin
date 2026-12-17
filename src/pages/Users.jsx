import { useState } from 'react';
import { Info, Plus, Search, Users as UsersIcon } from 'lucide-react';
import { departmentApi, userApi } from '../api/services';
import useApi from '../hooks/useApi';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { PageHeader } from '../components/Layout';
import { Button, ConfirmDialog, EmptyState, ErrorState, Field, Modal, Pagination, useDebounced } from '../components/ui';
import { ROLES, ROLE_LABELS, STAFF_TYPE_LABELS } from '../utils/constants';
import { formatDate, initials, timeAgo } from '../utils/format';

const TABS = [
  { value: '', label: 'All' },
  { value: ROLES.STUDENT, label: 'Students' },
  { value: ROLES.STAFF, label: 'Staff' },
  { value: ROLES.DEPARTMENT, label: 'Departments' },
  { value: ROLES.ADMIN, label: 'Administrators' },
];

export default function Users() {
  const { user: me } = useAuth();
  const toast = useToast();
  const [role, setRole] = useState('');
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const q = useDebounced(search.trim());
  const [editing, setEditing] = useState(null); // {} for new, user object for edit
  const [toggling, setToggling] = useState(null);
  const [busy, setBusy] = useState(false);

  const { data, meta, loading, error, reload } = useApi(
    () => userApi.list({ role, isActive: status, search: q, page, limit: 10 }),
    [role, status, q, page]
  );

  const toggle = async () => {
    setBusy(true);
    try {
      await userApi.setStatus(toggling._id, !toggling.isActive);
      toast(`${toggling.name} ${toggling.isActive ? 'deactivated' : 'activated'}.`);
      setToggling(null);
      reload(true);
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader title="User accounts" sub="Create department accounts and manage who can sign in">
        <button type="button" className="btn btn-primary" onClick={() => setEditing({})}>
          <Plus size={18} aria-hidden /> Add user
        </button>
      </PageHeader>
      <div className="content">
        <div className="alert alert-info">
          <Info size={18} aria-hidden />
          <span>Students and staff register themselves in the mobile app. Administrators create the accounts for responsible departments here.</span>
        </div>

        <section className="card">
          <div className="tabs" role="tablist" aria-label="Filter by role">
            {TABS.map((t) => (
              <button key={t.label} type="button" role="tab" className="tab" aria-selected={role === t.value} onClick={() => { setRole(t.value); setPage(1); }}>
                {t.label}
              </button>
            ))}
          </div>
          <div className="filters">
            <div className="grow">
              <label htmlFor="user-search" className="sr-only">Search users</label>
              <div className="input-icon">
                <Search size={18} aria-hidden />
                <input id="user-search" className="input" type="search" placeholder="Search by name, email or ID number" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
              </div>
            </div>
            <label htmlFor="user-status" className="sr-only">Status</label>
            <select id="user-status" className="select" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
              <option value="">Any status</option>
              <option value="true">Active</option>
              <option value="false">Deactivated</option>
            </select>
          </div>

          {error ? (
            <ErrorState error={error} onRetry={reload} />
          ) : !loading && data?.length === 0 ? (
            <EmptyState icon={UsersIcon} title="No users match this search" />
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th scope="col">User</th>
                    <th scope="col">Role</th>
                    <th scope="col">Department / ID</th>
                    <th scope="col">Status</th>
                    <th scope="col">Last sign-in</th>
                    <th scope="col"><span className="sr-only">Actions</span></th>
                  </tr>
                </thead>
                <tbody style={{ opacity: loading ? 0.5 : 1 }}>
                  {(data || []).map((u) => (
                    <tr key={u._id}>
                      <td>
                        <div className="row" style={{ gap: 12, flexWrap: 'nowrap' }}>
                          <span className="avatar light" aria-hidden>{initials(u.name)}</span>
                          <div style={{ minWidth: 0 }}>
                            <div style={{ fontWeight: 600 }}>{u.name}{u._id === me._id && <span className="subtle"> (you)</span>}</div>
                            <div className="cell-sub">{u.email}</div>
                          </div>
                        </div>
                      </td>
                      <td>
                        {ROLE_LABELS[u.role]}
                        {u.staffType && <div className="cell-sub">{STAFF_TYPE_LABELS[u.staffType]}</div>}
                      </td>
                      <td>{u.department?.name || u.idNumber || <span className="subtle">—</span>}</td>
                      <td>
                        {u.isActive ? <span className="pill pill-ok">Active</span> : <span className="pill pill-off">Deactivated</span>}
                        {u.mustChangePassword && u.isActive && <div className="cell-sub">Hasn't set a password</div>}
                      </td>
                      <td className="small" title={u.lastLoginAt ? formatDate(u.lastLoginAt) : ''}>
                        {u.lastLoginAt ? timeAgo(u.lastLoginAt) : <span className="subtle">Never</span>}
                      </td>
                      <td>
                        <div className="actions">
                          <button type="button" className="btn-link" onClick={() => setEditing(u)}>Edit</button>
                          {u._id !== me._id && (
                            <button type="button" className={`btn-link${u.isActive ? ' danger' : ''}`} onClick={() => setToggling(u)}>
                              {u.isActive ? 'Deactivate' : 'Activate'}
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
          <Pagination meta={meta} noun="users" onPage={setPage} />
        </section>
      </div>

      {editing && (
        <UserModal
          user={editing._id ? editing : null}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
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
            ? 'This account will no longer be able to sign in. Its complaints and responses stay in the records. You can activate it again at any time.'
            : 'This account will be able to sign in again.'}
        </ConfirmDialog>
      )}
    </>
  );
}

function UserModal({ user, onClose, onSaved }) {
  const toast = useToast();
  const { user: me } = useAuth();
  const isNew = !user;
  const { data: departments } = useApi(() => departmentApi.list(), []);
  const [form, setForm] = useState({
    name: user?.name || '',
    email: user?.email || '',
    role: user?.role || ROLES.DEPARTMENT,
    department: user?.department?._id || '',
    staffType: user?.staffType || '',
    idNumber: user?.idNumber || '',
    phone: user?.phone || '',
  });
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const isComplainant = [ROLES.STUDENT, ROLES.STAFF].includes(form.role);

  const save = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!form.name.trim()) errs.name = 'Enter a name';
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) errs.email = 'Enter a valid email address';
    if (form.role === ROLES.DEPARTMENT && !form.department) errs.department = 'Choose the department this account works for';
    if (form.role === ROLES.STAFF && !form.staffType) errs.staffType = 'Choose lecturer or admin staff';
    setErrors(errs);
    setMessage('');
    if (Object.keys(errs).length) return;

    const payload = {
      name: form.name.trim(),
      email: form.email.trim().toLowerCase(),
      role: form.role,
      department: form.role === ROLES.DEPARTMENT ? form.department : undefined,
      staffType: form.role === ROLES.STAFF ? form.staffType : undefined,
      idNumber: form.idNumber.trim() || undefined,
      phone: form.phone.trim() || undefined,
    };

    setBusy(true);
    try {
      if (isNew) {
        await userApi.create(payload);
        toast(`Account created. A temporary password was emailed to ${payload.email}.`);
      } else {
        await userApi.update(user._id, payload);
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
      title={isNew ? 'Add user' : `Edit ${user.name}`}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <Button type="submit" form="user-form" loading={busy}>{isNew ? 'Create account' : 'Save changes'}</Button>
        </>
      }
    >
      {message && <div className="alert alert-error" role="alert">{message}</div>}
      <form id="user-form" onSubmit={save} noValidate className="stack">
        <Field label="Full name or unit name" error={errors.name}>
          <input className="input" value={form.name} onChange={set('name')} maxLength={100} placeholder="e.g. Facilities Office" />
        </Field>
        <Field label="Email" error={errors.email} hint={isNew ? 'A temporary password is emailed to this address. The user must change it at first sign-in.' : undefined}>
          <input className="input" type="email" value={form.email} onChange={set('email')} />
        </Field>
        <Field label="Role" error={errors.role}>
          <select className="select" value={form.role} onChange={set('role')} disabled={user?._id === me._id}>
            <option value={ROLES.DEPARTMENT}>Department</option>
            <option value={ROLES.ADMIN}>Administrator</option>
            {(!isNew || isComplainant) && (
              <>
                <option value={ROLES.STUDENT}>Student</option>
                <option value={ROLES.STAFF}>Staff</option>
              </>
            )}
          </select>
        </Field>
        {form.role === ROLES.DEPARTMENT && (
          <Field label="Department" error={errors.department}>
            <select className="select" value={form.department} onChange={set('department')}>
              <option value="" disabled>Choose a department</option>
              {departments?.map((d) => <option key={d._id} value={d._id}>{d.name}</option>)}
            </select>
          </Field>
        )}
        {form.role === ROLES.STAFF && (
          <Field label="Staff type" error={errors.staffType}>
            <select className="select" value={form.staffType} onChange={set('staffType')}>
              <option value="" disabled>Choose</option>
              <option value="lecturer">Lecturer</option>
              <option value="admin_staff">Admin staff</option>
            </select>
          </Field>
        )}
        <div className="form-grid">
          {isComplainant && (
            <Field label={form.role === ROLES.STUDENT ? 'Student ID' : 'Staff ID'} error={errors.idNumber}>
              <input className="input" value={form.idNumber} onChange={set('idNumber')} maxLength={30} />
            </Field>
          )}
          <Field label="Phone" optional error={errors.phone}>
            <input className="input" type="tel" value={form.phone} onChange={set('phone')} placeholder="03-1234 5678" />
          </Field>
        </div>
      </form>
    </Modal>
  );
}
