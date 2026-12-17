// Pop-ups for complaint actions: categorize, assign, transfer, change status, resolve (with proof), reject,
// and give the complaint to a staff member of the department (person in charge or admin).
import { useEffect, useRef, useState } from 'react';
import { FileText, Paperclip, X } from 'lucide-react';
import { categoryApi, complaintApi, departmentApi, teamApi, userApi } from '../api/services';
import useApi from '../hooks/useApi';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';
import { Button, Field, Modal } from './ui';
import { REJECT_REASONS, STATUS } from '../utils/constants';
import { formatSize } from '../utils/format';

function useAction(onDone) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const run = async (fn, successMessage) => {
    setBusy(true);
    setError(null);
    try {
      const res = await fn();
      toast(successMessage);
      onDone(res);
      return true;
    } catch (err) {
      setError(err);
      return false;
    } finally {
      setBusy(false);
    }
  };
  return { busy, error, run };
}

const FormError = ({ error }) =>
  error && !Object.keys(error.fieldErrors || {}).length ? <div className="alert alert-error" role="alert">{error.message}</div> : null;

export function CategorizeModal({ complaint, onClose, onDone, onAssign }) {
  const { data: categories } = useApi(() => categoryApi.list(), []);
  const [category, setCategory] = useState(complaint.category?._id || '');
  const { busy, error, run } = useAction(() => {});

  const save = async (thenAssign) => {
    const name = categories?.find((c) => c._id === category)?.name || 'the selected category';
    const ok = await run(() => complaintApi.categorize(complaint._id, category), `Category set to ${name}.`);
    if (ok) (thenAssign ? onAssign : onDone)();
  };

  return (
    <Modal
      title={complaint.category ? 'Change category' : 'Categorize complaint'}
      description="The category decides which department is suggested when you assign it."
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
          {complaint.status === STATUS.SUBMITTED ? (
            <>
              <Button className="btn-secondary" loading={busy} disabled={!category} onClick={() => save(false)}>Save</Button>
              <Button loading={busy} disabled={!category} onClick={() => save(true)}>Save and assign</Button>
            </>
          ) : (
            <Button loading={busy} disabled={!category} onClick={() => save(false)}>Save</Button>
          )}
        </>
      }
    >
      <FormError error={error} />
      <Field label="Category" error={error?.fieldErrors?.category}>
        <select className="select" value={category} onChange={(e) => setCategory(e.target.value)}>
          <option value="" disabled>Choose a category</option>
          {categories?.map((c) => (
            <option key={c._id} value={c._id}>
              {c.name}{c.defaultDepartment ? ` → ${c.defaultDepartment.name}` : ''}
            </option>
          ))}
        </select>
      </Field>
    </Modal>
  );
}

export function AssignModal({ complaint, onClose, onDone }) {
  const { data: departments } = useApi(() => departmentApi.list(), []);
  const { data: categories } = useApi(() => categoryApi.list(), []);
  const suggested = categories?.find((c) => c._id === complaint.category?._id)?.defaultDepartment;
  const [department, setDepartment] = useState(complaint.department?._id || '');
  const [remark, setRemark] = useState('');
  const { busy, error, run } = useAction(onDone);
  const value = department || (complaint.department ? '' : suggested?._id || '');
  const isReassign = Boolean(complaint.department);

  const submit = () => {
    const name = departments?.find((d) => d._id === value)?.name || 'the department';
    run(() => complaintApi.assign(complaint._id, value, remark.trim()), `Complaint ${isReassign ? 'reassigned' : 'assigned'} to ${name}.`);
  };

  return (
    <Modal
      title={`${isReassign ? 'Reassign' : 'Assign'} ${complaint.complaintNo}`}
      description="The department and the complainant are notified."
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <Button loading={busy} disabled={!value || value === complaint.department?._id} onClick={submit}>
            {isReassign ? 'Reassign' : 'Assign'}
          </Button>
        </>
      }
    >
      <FormError error={error} />
      {!complaint.category && (
        <div className="alert alert-warn">This complaint has no category yet. You can still assign it, or categorize it first.</div>
      )}
      <Field
        label="Responsible department"
        hint={suggested ? `Suggested for ${complaint.category.name}: ${suggested.name}` : undefined}
        error={error?.fieldErrors?.department}
      >
        <select className="select" value={value} onChange={(e) => setDepartment(e.target.value)}>
          <option value="" disabled>Choose a department</option>
          {departments?.map((d) => (
            <option key={d._id} value={d._id}>
              {d.name}{d._id === suggested?._id ? ' (suggested)' : ''}{d._id === complaint.department?._id ? ' (current)' : ''}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Note for the department" optional error={error?.fieldErrors?.remark}>
        <textarea className="textarea" maxLength={500} value={remark} onChange={(e) => setRemark(e.target.value)} placeholder="e.g. Please check this before Friday's open day." />
      </Field>
    </Modal>
  );
}

// Department: pass a complaint that isn't theirs to the right department.
// After this the complaint disappears from this department's list.
export function TransferModal({ complaint, onClose, onDone }) {
  const { data: departments } = useApi(() => departmentApi.list(), []);
  const [department, setDepartment] = useState('');
  const [reason, setReason] = useState('');
  const { busy, error, run } = useAction(onDone);
  const others = departments?.filter((d) => d._id !== complaint.department?._id) || [];

  const submit = () => {
    const name = others.find((d) => d._id === department)?.name || 'the department';
    run(() => complaintApi.transfer(complaint._id, department, reason.trim()), `${complaint.complaintNo} transferred to ${name}.`);
  };

  return (
    <Modal
      title={`Transfer ${complaint.complaintNo}`}
      description="Use this when the complaint belongs to another department. They and the complainant are notified, and it leaves your list."
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <Button loading={busy} disabled={!department || !reason.trim()} onClick={submit}>Transfer</Button>
        </>
      }
    >
      <FormError error={error} />
      <Field label="Transfer to" error={error?.fieldErrors?.department}>
        <select className="select" value={department} onChange={(e) => setDepartment(e.target.value)}>
          <option value="" disabled>Choose a department</option>
          {others.map((d) => (
            <option key={d._id} value={d._id}>{d.name}</option>
          ))}
        </select>
      </Field>
      <Field label="Why does it belong to them?" hint="The other department and the history will show this." error={error?.fieldErrors?.reason}>
        <textarea
          className="textarea"
          maxLength={500}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder="e.g. This is about the Wi-Fi, which IT Centre handles."
        />
      </Field>
    </Modal>
  );
}

const STATUS_COPY = {
  [STATUS.IN_PROGRESS]: {
    title: 'Start work on',
    button: 'Start work',
    help: 'The complainant sees that work has started.',
    label: 'Remark',
    placeholder: 'e.g. A technician will inspect the unit tomorrow morning.',
  },
  [STATUS.CLOSED]: {
    title: 'Close',
    button: 'Close complaint',
    help: 'Closing ends the complaint without waiting for the complainant’s rating.',
    label: 'Remark',
    placeholder: 'e.g. No feedback after 7 days.',
  },
};

export function StatusModal({ complaint, next, onClose, onDone }) {
  const copy = STATUS_COPY[next];
  const [remark, setRemark] = useState('');
  const [localError, setLocalError] = useState('');
  const { busy, error, run } = useAction(onDone);

  const submit = () => {
    if (copy.required && !remark.trim()) {
      setLocalError('A remark is required');
      return;
    }
    setLocalError('');
    run(() => complaintApi.setStatus(complaint._id, next, remark.trim()), `Complaint is now ${next}.`);
  };

  return (
    <Modal
      title={`${copy.title} ${complaint.complaintNo}?`}
      description={copy.help}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <Button loading={busy} onClick={submit}>{copy.button}</Button>
        </>
      }
    >
      <FormError error={error} />
      <Field label={copy.label} optional={!copy.required} error={localError || error?.fieldErrors?.remark}>
        <textarea className="textarea" maxLength={1000} value={remark} onChange={(e) => setRemark(e.target.value)} placeholder={copy.placeholder} />
      </Field>
    </Modal>
  );
}

// Mark as resolved, with an optional note and optional proof of the finished work
// (photos or PDFs, the same limits as complaint evidence: up to 3 files, 5 MB each).
const PROOF_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
const MAX_PROOF = 3;
const MAX_PROOF_MB = 5;

export function ResolveModal({ complaint, onClose, onDone }) {
  const { isAdmin } = useAuth();
  const [note, setNote] = useState('');
  const [files, setFiles] = useState([]); // [{ file, preview }]
  const [fileError, setFileError] = useState('');
  const inputRef = useRef(null);
  const { busy, error, run } = useAction(onDone);

  // Free the photo previews when files are removed or the pop-up closes
  useEffect(() => () => files.forEach((f) => f.preview && URL.revokeObjectURL(f.preview)), [files]);

  const add = (e) => {
    const picked = [...e.target.files];
    e.target.value = ''; // so the same file can be picked again after removing it
    const problems = [];
    const ok = [];
    for (const file of picked) {
      if (!PROOF_TYPES.includes(file.type)) problems.push(`${file.name} is not a JPG, PNG, WEBP or PDF`);
      else if (file.size > MAX_PROOF_MB * 1024 * 1024) problems.push(`${file.name} is bigger than ${MAX_PROOF_MB} MB`);
      else ok.push({ file, preview: file.type.startsWith('image/') ? URL.createObjectURL(file) : null });
    }
    const room = MAX_PROOF - files.length;
    if (ok.length > room) problems.push(`You can attach up to ${MAX_PROOF} files`);
    ok.slice(room).forEach((f) => f.preview && URL.revokeObjectURL(f.preview));
    setFiles((cur) => [...cur, ...ok.slice(0, room)]);
    setFileError(problems.join('. '));
  };

  const remove = (i) => {
    setFiles((cur) => cur.filter((_, j) => j !== i));
    setFileError('');
  };

  const submit = () =>
    run(
      () => complaintApi.resolve(complaint._id, note.trim(), files.map((f) => f.file)),
      files.length ? 'Marked as resolved with proof. The complainant has been notified.' : 'Marked as resolved. The complainant has been notified.'
    );

  return (
    <Modal
      title={`Mark ${complaint.complaintNo} as resolved?`}
      description="The complainant is notified and asked to rate the outcome. They can also say it is not fixed, which reopens it."
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <Button loading={busy} onClick={submit}>Mark resolved</Button>
        </>
      }
    >
      <FormError error={error} />
      {isAdmin && (
        <p className="small muted">You are resolving this on behalf of {complaint.department?.name || 'the department'}.</p>
      )}
      <Field label="What was done" optional error={error?.fieldErrors?.note}>
        <textarea
          className="textarea"
          maxLength={1000}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="e.g. Compressor replaced on 22 Oct. Unit tested and cooling normally."
        />
      </Field>

      <div className="field">
        <span className="label">
          Proof of work <span className="subtle" style={{ fontWeight: 500 }}>(optional)</span>
        </span>
        <span className="hint" style={{ marginTop: 0 }}>
          Photos or PDFs of the finished work. Up to {MAX_PROOF} files, {MAX_PROOF_MB} MB each. The complainant sees them in the app.
        </span>
        {files.length > 0 && (
          <div className="files" style={{ marginTop: 6 }}>
            {files.map((f, i) => (
              <div key={`${f.file.name}-${i}`} className="file" style={{ position: 'relative' }}>
                <div className="file-thumb">
                  {f.preview ? <img src={f.preview} alt={f.file.name} /> : <FileText size={32} aria-hidden />}
                </div>
                <div className="file-name" title={f.file.name}>
                  {f.file.name}
                  <div className="xs subtle" style={{ fontWeight: 500 }}>{f.preview ? 'Photo' : 'PDF'} · {formatSize(f.file.size)}</div>
                </div>
                <button
                  type="button"
                  onClick={() => remove(i)}
                  aria-label={`Remove ${f.file.name}`}
                  title="Remove"
                  style={{
                    position: 'absolute', top: 6, right: 6, width: 28, height: 28, borderRadius: 14, border: 0,
                    background: 'rgba(15, 23, 42, 0.7)', color: '#fff', display: 'grid', placeItems: 'center', cursor: 'pointer',
                  }}
                >
                  <X size={16} aria-hidden />
                </button>
              </div>
            ))}
          </div>
        )}
        {files.length < MAX_PROOF && (
          <div style={{ marginTop: 6 }}>
            <button type="button" className="btn btn-secondary" onClick={() => inputRef.current?.click()}>
              <Paperclip size={16} aria-hidden /> {files.length ? 'Add another file' : 'Attach proof'}
            </button>
            <input
              ref={inputRef}
              type="file"
              accept=".jpg,.jpeg,.png,.webp,.pdf,image/jpeg,image/png,image/webp,application/pdf"
              multiple
              onChange={add}
              style={{ display: 'none' }}
              aria-hidden
              tabIndex={-1}
            />
          </div>
        )}
        {fileError && <span className="error" role="alert">{fileError}</span>}
      </div>
    </Modal>
  );
}

export function RejectModal({ complaint, onClose, onDone }) {
  const [reason, setReason] = useState(REJECT_REASONS[0]);
  const [note, setNote] = useState('');
  const [localError, setLocalError] = useState('');
  const { busy, error, run } = useAction(onDone);

  const submit = () => {
    if (!note.trim()) {
      setLocalError('Add a note so the complainant knows why');
      return;
    }
    setLocalError('');
    run(() => complaintApi.reject(complaint._id, reason, note.trim()), `Complaint rejected (${reason}). The complainant has been notified.`);
  };

  return (
    <Modal
      title={`Reject ${complaint.complaintNo}?`}
      description="The complainant sees the reason in the mobile app."
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <Button className="btn-danger" loading={busy} onClick={submit}>Reject complaint</Button>
        </>
      }
    >
      <FormError error={error} />
      <fieldset style={{ border: 0, padding: 0, margin: 0 }}>
        <legend className="label" style={{ marginBottom: 8 }}>Reason</legend>
        <div className="radio-list">
          {REJECT_REASONS.map((r) => (
            <label key={r} className="radio">
              <input type="radio" name="reason" value={r} checked={reason === r} onChange={() => setReason(r)} />
              {r}
            </label>
          ))}
        </div>
      </fieldset>
      <Field label="Note to complainant" error={localError || error?.fieldErrors?.note}>
        <textarea className="textarea" maxLength={1000} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Add a note so the complainant knows why." />
      </Field>
    </Modal>
  );
}

// The department's person in charge (or an admin) gives the complaint to one staff member.
// The list shows how many open complaints each person already has, to spread the work fairly.
export function HandlerModal({ complaint, onClose, onDone }) {
  const { isAdmin, user } = useAuth();
  const deptId = complaint.department?._id || complaint.department;
  const { data, loading } = useApi(
    () =>
      isAdmin
        ? userApi.list({ role: 'department', department: deptId, isActive: 'true', limit: 100 }).then((r) => ({ data: r.data }))
        : teamApi.list().then((r) => ({ data: r.data.members.filter((m) => m.isActive) })),
    [isAdmin, deptId]
  );
  const current = complaint.handledBy?._id || complaint.handledBy || '';
  const [picked, setPicked] = useState('');
  const { busy, error, run } = useAction(onDone);
  const people = (data || []).filter((m) => m._id !== current);

  const save = () => {
    const name = people.find((m) => m._id === picked)?.name || 'They';
    run(() => complaintApi.setHandler(complaint._id, picked), `${name} is now handling ${complaint.complaintNo}.`);
  };

  return (
    <Modal
      title={complaint.handledBy ? 'Give to someone else' : 'Give to a staff member'}
      description={`${complaint.department?.name || 'Department'} staff. They get a notification, and only they can update the complaint.`}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <Button loading={busy} disabled={!picked} onClick={save}>Give to this person</Button>
        </>
      }
    >
      <FormError error={error} />
      {complaint.handledBy?.name && <p className="small muted">Now handled by <strong>{complaint.handledBy.name}</strong>.</p>}
      <Field label="Staff member" error={error?.fieldErrors?.user}>
        <select className="select" value={picked} onChange={(e) => setPicked(e.target.value)} disabled={loading}>
          <option value="" disabled>{loading ? 'Loading staff…' : people.length ? 'Choose a staff member' : 'No other active staff in this department'}</option>
          {people.map((m) => (
            <option key={m._id} value={m._id}>
              {m.name}{m._id === user?._id ? ' (you)' : ''}{m.openCount != null ? ` · ${m.openCount} open` : ''}
            </option>
          ))}
        </select>
      </Field>
    </Modal>
  );
}
