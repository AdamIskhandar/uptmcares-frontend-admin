import { useState } from 'react';
import { Info, Plus, Tag } from 'lucide-react';
import { categoryApi, departmentApi } from '../api/services';
import useApi from '../hooks/useApi';
import { useToast } from '../context/ToastContext';
import { PageHeader } from '../components/Layout';
import { Button, ConfirmDialog, EmptyState, ErrorState, Field, Loading, Modal } from '../components/ui';

export default function Categories() {
  const toast = useToast();
  const [tab, setTab] = useState('categories');
  const cats = useApi(() => categoryApi.list(true), []);
  const depts = useApi(() => departmentApi.list(true), []);
  const [editing, setEditing] = useState(null); // { kind, item? }
  const [toggling, setToggling] = useState(null); // { kind, item }
  const [busy, setBusy] = useState(false);

  const isCats = tab === 'categories';
  const active = isCats ? cats : depts;

  const toggle = async () => {
    const { kind, item } = toggling;
    setBusy(true);
    try {
      const api = kind === 'category' ? categoryApi : departmentApi;
      await api.setStatus(item._id, !item.isActive);
      toast(`${item.name} ${item.isActive ? 'deactivated' : 'activated'}.`);
      setToggling(null);
      cats.reload(true);
      depts.reload(true);
    } catch (err) {
      toast(err.message, 'error');
      setToggling(null);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader title="Categories and departments" sub="Set up the complaint categories and where each one is routed">
        <button type="button" className="btn btn-primary" onClick={() => setEditing({ kind: isCats ? 'category' : 'department' })}>
          <Plus size={18} aria-hidden /> {isCats ? 'Add category' : 'Add department'}
        </button>
      </PageHeader>
      <div className="content">
        <section className="card">
          <div className="tabs" role="tablist">
            <button type="button" role="tab" className="tab" aria-selected={isCats} onClick={() => setTab('categories')}>
              Categories {cats.data && <span className="n">{cats.data.length}</span>}
            </button>
            <button type="button" role="tab" className="tab" aria-selected={!isCats} onClick={() => setTab('departments')}>
              Departments {depts.data && <span className="n">{depts.data.length}</span>}
            </button>
          </div>
          <div style={{ padding: 16 }}>
            <div className="alert alert-info">
              <Info size={18} aria-hidden />
              <span>
                {isCats
                  ? 'Complainants pick a category in the mobile app. The default department is suggested when the administrator assigns the complaint.'
                  : 'Departments receive assigned complaints. The department email and the person in charge are emailed each time a complaint is assigned. Create a department account for the person in charge under User accounts, using the same email: they can then add the rest of their staff in My team.'}
              </span>
            </div>
          </div>

          {active.loading && !active.data ? (
            <Loading />
          ) : active.error ? (
            <ErrorState error={active.error} onRetry={active.reload} />
          ) : active.data.length === 0 ? (
            <EmptyState icon={Tag} title={isCats ? 'No categories yet' : 'No departments yet'} />
          ) : (
            <div className="table-wrap">
              {isCats ? (
                <table className="table">
                  <thead>
                    <tr>
                      <th scope="col">Category</th>
                      <th scope="col">Default department</th>
                      <th scope="col" className="num">Complaints</th>
                      <th scope="col">Status</th>
                      <th scope="col"><span className="sr-only">Actions</span></th>
                    </tr>
                  </thead>
                  <tbody>
                    {cats.data.map((c) => (
                      <tr key={c._id}>
                        <td style={{ maxWidth: 420 }}>
                          <div style={{ fontWeight: 600 }}>{c.name}</div>
                          <div className="cell-sub">{c.description || 'No description'}</div>
                        </td>
                        <td>{c.defaultDepartment?.name || <span className="subtle">None</span>}</td>
                        <td className="num">{c.complaintCount ?? 0}</td>
                        <td>{c.isActive ? <span className="pill pill-ok">Active</span> : <span className="pill pill-off">Inactive</span>}</td>
                        <td>
                          <div className="actions">
                            <button type="button" className="btn-link" onClick={() => setEditing({ kind: 'category', item: c })}>Edit</button>
                            <button type="button" className={`btn-link${c.isActive ? ' danger' : ''}`} onClick={() => setToggling({ kind: 'category', item: c })}>
                              {c.isActive ? 'Deactivate' : 'Activate'}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <table className="table">
                  <thead>
                    <tr>
                      <th scope="col">Department</th>
                      <th scope="col">Contact email</th>
                      <th scope="col">Person in charge</th>
                      <th scope="col" className="num">Open</th>
                      <th scope="col">Status</th>
                      <th scope="col"><span className="sr-only">Actions</span></th>
                    </tr>
                  </thead>
                  <tbody>
                    {depts.data.map((d) => (
                      <tr key={d._id}>
                        <td>
                          <div style={{ fontWeight: 600 }}>{d.name}</div>
                          {d.phone && <div className="cell-sub">{d.phone}</div>}
                        </td>
                        <td>{d.email || <span className="subtle">—</span>}</td>
                        <td>
                          {d.personInCharge || (!d.personInChargeEmail && <span className="subtle">—</span>)}
                          {d.personInChargeEmail && <div className="cell-sub">{d.personInChargeEmail}</div>}
                        </td>
                        <td className="num">{d.openComplaints ?? 0}</td>
                        <td>{d.isActive ? <span className="pill pill-ok">Active</span> : <span className="pill pill-off">Inactive</span>}</td>
                        <td>
                          <div className="actions">
                            <button type="button" className="btn-link" onClick={() => setEditing({ kind: 'department', item: d })}>Edit</button>
                            <button type="button" className={`btn-link${d.isActive ? ' danger' : ''}`} onClick={() => setToggling({ kind: 'department', item: d })}>
                              {d.isActive ? 'Deactivate' : 'Activate'}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}
        </section>
        <p className="small subtle">Items with complaints are deactivated, never deleted, so past records and reports stay intact.</p>
      </div>

      {editing && (
        <EditModal
          kind={editing.kind}
          item={editing.item}
          departments={depts.data?.filter((d) => d.isActive) || []}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            cats.reload(true);
            depts.reload(true);
          }}
        />
      )}
      {toggling && (
        <ConfirmDialog
          title={`${toggling.item.isActive ? 'Deactivate' : 'Activate'} ${toggling.item.name}?`}
          confirmLabel={toggling.item.isActive ? 'Deactivate' : 'Activate'}
          danger={toggling.item.isActive}
          loading={busy}
          onConfirm={toggle}
          onClose={() => setToggling(null)}
        >
          {toggling.item.isActive
            ? toggling.kind === 'category'
              ? 'Complainants will no longer see this category in the mobile app. Existing complaints keep it.'
              : 'No new complaints can be assigned to this department. A department with open complaints cannot be deactivated.'
            : 'It will be available again for new complaints.'}
        </ConfirmDialog>
      )}
    </>
  );
}

function EditModal({ kind, item, departments, onClose, onSaved }) {
  const toast = useToast();
  const isCat = kind === 'category';
  const [form, setForm] = useState(
    isCat
      ? { name: item?.name || '', description: item?.description || '', defaultDepartment: item?.defaultDepartment?._id || '' }
      : { name: item?.name || '', email: item?.email || '', personInCharge: item?.personInCharge || '', personInChargeEmail: item?.personInChargeEmail || '', phone: item?.phone || '' }
  );
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const save = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      setErrors({ name: `Enter a ${kind} name` });
      return;
    }
    setErrors({});
    setMessage('');
    setBusy(true);
    const payload = Object.fromEntries(Object.entries(form).map(([k, v]) => [k, v.trim ? v.trim() : v]));
    if (isCat && !payload.defaultDepartment) payload.defaultDepartment = null;
    try {
      const api = isCat ? categoryApi : departmentApi;
      if (item) await api.update(item._id, payload);
      else await api.create(payload);
      toast(item ? 'Changes saved.' : `${payload.name} added.`);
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
      title={`${item ? 'Edit' : 'Add'} ${kind}`}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <Button type="submit" form="edit-form" loading={busy}>Save</Button>
        </>
      }
    >
      {message && <div className="alert alert-error" role="alert">{message}</div>}
      <form id="edit-form" onSubmit={save} noValidate className="stack">
        <Field label="Name" error={errors.name}>
          <input className="input" value={form.name} onChange={set('name')} maxLength={isCat ? 60 : 100} />
        </Field>
        {isCat ? (
          <>
            <Field label="Description shown to complainants" optional error={errors.description}>
              <textarea className="textarea" value={form.description} onChange={set('description')} maxLength={300} placeholder="e.g. Air-conditioning, lifts, furniture and building repairs" />
            </Field>
            <Field label="Default department" optional hint="Suggested when an administrator assigns a complaint in this category." error={errors.defaultDepartment}>
              <select className="select" value={form.defaultDepartment} onChange={set('defaultDepartment')}>
                <option value="">None</option>
                {departments.map((d) => <option key={d._id} value={d._id}>{d.name}</option>)}
              </select>
            </Field>
          </>
        ) : (
          <>
            <div className="form-grid">
              <Field label="Department email" optional hint="Gets an email when a complaint is assigned." error={errors.email}>
                <input className="input" type="email" value={form.email} onChange={set('email')} />
              </Field>
              <Field label="Phone" optional error={errors.phone}>
                <input className="input" type="tel" value={form.phone} onChange={set('phone')} />
              </Field>
            </div>
            <div className="form-grid">
              <Field label="Person in charge" optional error={errors.personInCharge}>
                <input className="input" value={form.personInCharge} onChange={set('personInCharge')} maxLength={100} />
              </Field>
              <Field label="Person in charge email" optional hint="Also gets the assignment email. The department account with this email is the person in charge: they can add their own staff in My team." error={errors.personInChargeEmail}>
                <input className="input" type="email" value={form.personInChargeEmail} onChange={set('personInChargeEmail')} />
              </Field>
            </div>
          </>
        )}
      </form>
    </Modal>
  );
}
