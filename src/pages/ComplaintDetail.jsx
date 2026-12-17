import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowRightLeft, Ban, CheckCircle2, FileText, Hand, PlayCircle, RotateCcw, Send, Tag, Undo2, UserCheck, UserRoundCheck, XCircle } from 'lucide-react';
import { complaintApi } from '../api/services';
import { fileUrl } from '../api/client';
import useApi from '../hooks/useApi';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { PageHeader } from '../components/Layout';
import { Button, ConfirmDialog, EmptyState, ErrorState, Field, Loading, Stars, StatusBadge } from '../components/ui';
import { AssignModal, CategorizeModal, HandlerModal, RejectModal, ResolveModal, StatusModal, TransferModal } from '../components/ComplaintModals';
import { ROLE_LABELS, STAFF_TYPE_LABELS, STATUS } from '../utils/constants';
import { formatDateTime, formatDays, formatSize, initials, timeAgo } from '../utils/format';

export default function ComplaintDetail() {
  const { id } = useParams();
  const { isAdmin, isPic, user } = useAuth();
  const navigate = useNavigate();
  const { data: c, loading, error, reload, setData } = useApi(() => complaintApi.get(id), [id]);

  // Pick up new chat messages from the complainant: check every 20 seconds while the tab is visible.
  // Errors are ignored here so a short network blip doesn't replace the page with an error.
  useEffect(() => {
    const timer = setInterval(() => {
      if (document.visibilityState !== 'visible') return;
      complaintApi.get(id).then((res) => setData(() => res.data)).catch(() => {});
    }, 20000);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);
  const [modal, setModal] = useState(null); // 'categorize' | 'assign' | 'transfer' | 'reject' | 'resolve' | 'handler' | 'release' | { status }
  const listLabel = isAdmin ? 'All complaints' : 'Assigned complaints';

  const header = (
    <PageHeader
      title={c?.complaintNo || 'Complaint'}
      sub={
        <nav aria-label="Breadcrumb">
          <Link to="/complaints" className="btn-link small" style={{ fontWeight: 500 }}>{listLabel}</Link>
          <span className="subtle"> / {c?.complaintNo || '…'}</span>
        </nav>
      }
    />
  );

  if (loading && !c) return <>{header}<div className="content"><Loading /></div></>;
  if (error) {
    return (
      <>
        {header}
        <div className="content">
          <div className="card">
            {error.status === 404 ? (
              <EmptyState title="Complaint not found" action={<Link to="/complaints" className="btn btn-primary">Back to {listLabel.toLowerCase()}</Link>}>
                It may not exist, or it is not assigned to your department.
              </EmptyState>
            ) : (
              <ErrorState error={error} onRetry={reload} />
            )}
          </div>
        </div>
      </>
    );
  }

  const done = () => {
    setModal(null);
    reload(true);
  };

  // Who may work on it: admins always; department staff only when it is theirs or nobody has claimed it
  const handlerId = c.handledBy?._id || c.handledBy || null;
  const mine = Boolean(handlerId) && handlerId === user?._id;
  const work = { mine, canWork: isAdmin || !handlerId || mine, canOverride: isAdmin || isPic };

  return (
    <>
      {header}
      <div className="content">
        <section className="card card-pad">
          <div className="spread" style={{ alignItems: 'flex-start' }}>
            <div className="stack" style={{ gap: 8, minWidth: 0, flex: '1 1 380px' }}>
              <div className="row" style={{ gap: 10 }}>
                <h2 style={{ fontSize: 22, fontWeight: 700, lineHeight: 1.3 }}>{c.title}</h2>
                <StatusBadge status={c.status} />
              </div>
              <p className="small muted">
                {c.complaintNo} · Submitted {formatDateTime(c.createdAt)}
              </p>
            </div>
            <Actions c={c} isAdmin={isAdmin} work={work} open={setModal} />
          </div>
          <HandlerBar c={c} isAdmin={isAdmin} work={work} open={setModal} onClaimed={(data) => setData(() => data)} />
        </section>

        <ReopenedAlert c={c} />

        {c.status === STATUS.REJECTED && c.rejection && (
          <div className="alert alert-error">
            <XCircle size={20} aria-hidden />
            <div>
              <strong>Rejected: {c.rejection.reason}</strong>
              <div style={{ marginTop: 4 }}>{c.rejection.note}</div>
              <div className="xs" style={{ marginTop: 6, opacity: 0.8 }}>
                By {c.rejection.by?.name || 'Administrator'} · {formatDateTime(c.rejection.at)}. The complainant has been notified.
              </div>
            </div>
          </div>
        )}

        <div className="detail-grid">
          <div className="stack" style={{ gap: 24 }}>
            <section className="card" aria-labelledby="details">
              <div className="card-head"><h2 id="details">Complaint details</h2></div>
              <div className="card-pad stack" style={{ gap: 22 }}>
                <dl className="dl">
                  <div>
                    <dt>Category</dt>
                    <dd>{c.category?.name || <span className="subtle">Uncategorized</span>}</dd>
                  </div>
                  <div>
                    <dt>Responsible department</dt>
                    <dd>
                      {c.department?.name || <span className="subtle">Not assigned yet</span>}
                      {c.department && c.autoAssigned && <div className="cell-sub">Assigned automatically by category</div>}
                    </dd>
                  </div>
                  {c.department && (
                    <div>
                      <dt>Handled by</dt>
                      <dd>
                        {c.handledBy?.name ? (
                          <>
                            {c.handledBy.name}{mine && <span className="subtle"> (you)</span>}
                            {c.claimedAt && <div className="cell-sub">Since {formatDateTime(c.claimedAt)}</div>}
                          </>
                        ) : (
                          <span className="subtle">Nobody yet</span>
                        )}
                      </dd>
                    </div>
                  )}
                  <div>
                    <dt>Submitted by</dt>
                    <dd>
                      {c.complainant?.name} ({c.complainant?.staffType ? STAFF_TYPE_LABELS[c.complainant.staffType] : ROLE_LABELS[c.complainant?.role]})
                      <div className="cell-sub">{c.complainant?.idNumber}{c.complainant?.email ? ` · ${c.complainant.email}` : ''}</div>
                    </dd>
                  </div>
                  <div>
                    <dt>Location</dt>
                    <dd>{c.location || '—'}</dd>
                  </div>
                </dl>
                <div>
                  <h3 className="label" style={{ marginBottom: 8 }}>Description</h3>
                  <p className="prose">{c.description}</p>
                </div>
                <div>
                  <h3 className="label" style={{ marginBottom: 10 }}>Evidence</h3>
                  {c.evidence?.length ? <Evidence files={c.evidence} /> : <p className="small subtle">No files attached.</p>}
                </div>
              </div>
            </section>

            {c.resolutions?.length > 0 && <Resolution c={c} />}

            <Responses c={c} work={work} onSent={() => reload(true)} />
          </div>

          <div className="stack" style={{ gap: 24 }}>
            {c.feedback?.rating && (
              <section className="card card-pad stack" style={{ gap: 10 }} aria-label="Complainant feedback">
                <h2 className="section-title">Complainant feedback</h2>
                <Stars rating={c.feedback.rating} />
                {c.feedback.comment && <p className="prose">“{c.feedback.comment}”</p>}
                <p className="xs subtle">{formatDateTime(c.feedback.at)}</p>
              </section>
            )}
            <section className="card" aria-labelledby="progress">
              <div className="card-head">
                <h2 id="progress">Progress</h2>
                {c.resolutionDays != null && <span className="small muted">Resolved in {formatDays(c.resolutionDays)}</span>}
              </div>
              <div className="card-pad">
                <ol className="timeline">
                  {c.timeline.map((t, i) => (
                    <li key={i} className={i === c.timeline.length - 1 ? 'current' : ''}>
                      <span className="dot" aria-hidden />
                      <div className="row" style={{ gap: 8 }}>
                        <strong className="small">{t.status}</strong>
                        <span className="xs subtle">{formatDateTime(t.at)}</span>
                      </div>
                      {t.remark && <p className="small muted" style={{ marginTop: 4, lineHeight: 1.5 }}>{t.remark}</p>}
                      {t.by?.name ? (
                        <p className="xs subtle" style={{ marginTop: 2 }}>by {t.by.name}</p>
                      ) : i > 0 ? (
                        <p className="xs subtle" style={{ marginTop: 2 }}>by UPTMCares (automatic)</p>
                      ) : null}
                    </li>
                  ))}
                </ol>
              </div>
            </section>
          </div>
        </div>
      </div>

      {modal === 'categorize' && <CategorizeModal complaint={c} onClose={() => setModal(null)} onDone={done} onAssign={() => { reload(true); setModal('assign'); }} />}
      {modal === 'assign' && <AssignModal complaint={c} onClose={() => setModal(null)} onDone={done} />}
      {/* After a transfer this department can no longer open the complaint, so go back to the list */}
      {modal === 'transfer' && <TransferModal complaint={c} onClose={() => setModal(null)} onDone={() => navigate('/complaints')} />}
      {modal === 'reject' && <RejectModal complaint={c} onClose={() => setModal(null)} onDone={done} />}
      {modal === 'resolve' && <ResolveModal complaint={c} onClose={() => setModal(null)} onDone={done} />}
      {modal?.status && <StatusModal complaint={c} next={modal.status} onClose={() => setModal(null)} onDone={done} />}
      {modal === 'handler' && <HandlerModal complaint={c} onClose={() => setModal(null)} onDone={done} />}
      {modal === 'release' && <ReleaseDialog c={c} mine={mine} onClose={() => setModal(null)} onDone={done} />}
    </>
  );
}

// The buttons shown depend on the user's role and the complaint's current status
function Actions({ c, isAdmin, work, open }) {
  const s = c.status;
  const buttons = [];
  // Someone else in the department is handling it: only they can update it (HandlerBar explains why)
  const blocked = !work.canWork;
  const unclaimed = !isAdmin && !c.handledBy && [STATUS.ASSIGNED, STATUS.IN_PROGRESS].includes(s);

  if (isAdmin && [STATUS.SUBMITTED, STATUS.ASSIGNED].includes(s)) {
    buttons.push(<button key="rej" type="button" className="btn btn-danger-outline" onClick={() => open('reject')}><Ban size={16} aria-hidden /> Reject</button>);
    buttons.push(<button key="cat" type="button" className="btn btn-secondary" onClick={() => open('categorize')}><Tag size={16} aria-hidden /> {c.category ? 'Change category' : 'Categorize'}</button>);
  }
  if (isAdmin && [STATUS.SUBMITTED, STATUS.ASSIGNED, STATUS.IN_PROGRESS].includes(s)) {
    const primary = s === STATUS.SUBMITTED;
    buttons.push(
      <button key="asg" type="button" className={`btn ${primary ? 'btn-primary' : 'btn-secondary'}`} onClick={() => open('assign')}>
        <UserCheck size={16} aria-hidden /> {c.department ? 'Reassign' : 'Assign'}
      </button>
    );
  }
  if (s === STATUS.ASSIGNED && !blocked) {
    buttons.push(
      <button key="start" type="button" className="btn btn-primary" onClick={() => open({ status: STATUS.IN_PROGRESS })}>
        <PlayCircle size={16} aria-hidden /> {unclaimed ? 'Claim and start work' : 'Start work'}
      </button>
    );
  }
  if (s === STATUS.IN_PROGRESS && !blocked) {
    buttons.push(<button key="res" type="button" className="btn btn-primary" onClick={() => open('resolve')}><CheckCircle2 size={16} aria-hidden /> Mark as resolved</button>);
  }
  // A department can pass a complaint that isn't theirs to the right department
  if (!isAdmin && [STATUS.ASSIGNED, STATUS.IN_PROGRESS].includes(s) && (!blocked || work.canOverride)) {
    buttons.unshift(
      <button key="transfer" type="button" className="btn btn-secondary" onClick={() => open('transfer')}>
        <ArrowRightLeft size={16} aria-hidden /> Transfer
      </button>
    );
  }
  if (isAdmin && s === STATUS.RESOLVED) {
    buttons.push(<button key="close" type="button" className="btn btn-primary" onClick={() => open({ status: STATUS.CLOSED })}><CheckCircle2 size={16} aria-hidden /> Close complaint</button>);
  }

  if (!buttons.length) {
    const note =
      s === STATUS.RESOLVED ? 'Waiting for the complainant to rate the outcome, or to say it is not fixed.' : s === STATUS.CLOSED ? 'This complaint is closed.' : s === STATUS.REJECTED ? 'This complaint was rejected.' : null;
    return note ? <p className="small muted" style={{ alignSelf: 'center' }}>{note}</p> : null;
  }
  return <div className="row" style={{ gap: 10 }}>{buttons}</div>;
}

// Who is handling the complaint inside the department, with Claim / Release / Give to buttons.
// One person per complaint, so two staff never work on the same one.
function HandlerBar({ c, isAdmin, work, open, onClaimed }) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const open_ = [STATUS.ASSIGNED, STATUS.IN_PROGRESS].includes(c.status);
  if (!c.department || (!open_ && !c.handledBy)) return null;

  const claim = async () => {
    setBusy(true);
    try {
      const res = await complaintApi.claim(c._id);
      toast('You are now handling this complaint.');
      onClaimed(res.data);
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  const name = c.handledBy?.name;
  let text;
  if (!open_) text = <>Handled by <strong>{name}</strong></>;
  else if (!name) text = <><strong>Nobody is handling this yet.</strong> {isAdmin ? 'Department staff claim it, or you can give it to someone.' : 'Claim it so the rest of the team knows you are on it.'}</>;
  else if (work.mine) text = <><strong>You are handling this complaint.</strong> Only you can update it.</>;
  else text = <><strong>{name} is handling this complaint.</strong> {work.canOverride ? 'You can give it to someone else if needed.' : 'Only they can update it. Ask your person in charge if it needs someone else.'}</>;

  return (
    <div className={`handler-bar${!name && open_ ? ' free' : work.mine ? ' mine' : ''}`}>
      <span className="handler-icon" aria-hidden>{name ? <UserRoundCheck size={18} /> : <Hand size={18} />}</span>
      <p className="small grow">{text}</p>
      {open_ && (
        <div className="row" style={{ gap: 8 }}>
          {!name && !isAdmin && (
            <Button className="btn-primary btn-sm" loading={busy} onClick={claim}><Hand size={15} aria-hidden /> Claim</Button>
          )}
          {name && (work.mine || work.canOverride) && (
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => open('release')}><Undo2 size={15} aria-hidden /> Release</button>
          )}
          {work.canOverride && (
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => open('handler')}>
              <UserCheck size={15} aria-hidden /> {name ? 'Give to someone else' : 'Give to someone'}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

function ReleaseDialog({ c, mine, onClose, onDone }) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const release = async () => {
    setBusy(true);
    try {
      await complaintApi.release(c._id);
      toast('Released. Anyone in the department can claim it now.');
      onDone();
    } catch (err) {
      toast(err.message, 'error');
      setBusy(false);
    }
  };
  return (
    <ConfirmDialog
      title={mine ? 'Release this complaint?' : `Take this complaint off ${c.handledBy?.name}?`}
      confirmLabel="Release"
      loading={busy}
      onConfirm={release}
      onClose={onClose}
    >
      {mine
        ? 'You will stop handling it, and anyone in your department can claim it. Its status and messages stay as they are.'
        : `${c.handledBy?.name} will stop handling it and gets a notification. Anyone in the department can then claim it.`}
    </ConfirmDialog>
  );
}

// Shown while a complaint is back In Progress because the complainant said it is not fixed
function ReopenedAlert({ c }) {
  const last = c.reopens?.at(-1);
  const lastResolved = c.resolutions?.at(-1);
  if (c.status !== STATUS.IN_PROGRESS || !last) return null;
  if (lastResolved && new Date(lastResolved.at) > new Date(last.at)) return null;
  return (
    <div className="alert alert-warn" role="status">
      <RotateCcw size={20} aria-hidden />
      <div>
        <strong>Reopened by the complainant: not fixed yet</strong>
        <div style={{ marginTop: 4 }}>“{last.reason}”</div>
        <div className="xs" style={{ marginTop: 6, opacity: 0.8 }}>
          {last.by?.name || 'Complainant'} · {formatDateTime(last.at)}
          {c.reopens.length > 1 ? ` · reopened ${c.reopens.length} times` : ''}. Fix the problem, then mark it resolved again.
        </div>
      </div>
    </div>
  );
}

// What the department did to resolve it: note and proof files. Earlier attempts (before a reopen) are listed below.
function Resolution({ c }) {
  const items = [...c.resolutions].reverse(); // newest first
  // While it is back In Progress after a reopen, every resolution so far was an earlier attempt
  const latestStands = c.status !== STATUS.IN_PROGRESS;
  return (
    <section className="card" aria-labelledby="resolution">
      <div className="card-head">
        <h2 id="resolution">Resolution</h2>
        {items.length > 1 && <span className="small muted">Resolved {items.length} times</span>}
      </div>
      <div className="card-pad stack" style={{ gap: 22 }}>
        {items.map((r, i) => (
          <div key={r._id || i} className="stack" style={{ gap: 10, ...(i > 0 ? { paddingTop: 18, borderTop: '1px solid var(--line, #e2e8f0)' } : {}) }}>
            <div className="row" style={{ gap: 8 }}>
              <strong className="small">{i === 0 && latestStands ? 'Latest' : 'Earlier attempt (complainant said not fixed)'}</strong>
              <span className="xs subtle">{formatDateTime(r.at)}{r.by?.name ? ` · by ${r.by.name}` : ''}</span>
            </div>
            {r.note ? <p className="prose">{r.note}</p> : <p className="small subtle">No note added.</p>}
            <div>
              <h3 className="label" style={{ marginBottom: 10 }}>Proof of work</h3>
              {r.proof?.length ? <Evidence files={r.proof} /> : <p className="small subtle">No proof attached.</p>}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function Evidence({ files }) {
  return (
    <div className="files">
      {files.map((f) => {
        const url = fileUrl(f.url);
        const isImage = f.mimeType?.startsWith('image/');
        return (
          <a key={f.url} href={url} target="_blank" rel="noreferrer" className="file">
            <div className="file-thumb">
              {isImage ? <img src={url} alt={f.originalName} loading="lazy" /> : <FileText size={32} aria-hidden />}
            </div>
            <div className="file-name" title={f.originalName}>
              {f.originalName}
              <div className="xs subtle" style={{ fontWeight: 500 }}>{isImage ? 'Photo' : 'PDF'} · {formatSize(f.size)}</div>
            </div>
          </a>
        );
      })}
    </div>
  );
}

function Responses({ c, work, onSent }) {
  const toast = useToast();
  const { isDepartment } = useAuth();
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const chatOpen = ![STATUS.CLOSED, STATUS.REJECTED].includes(c.status) && !(isDepartment && c.status === STATUS.SUBMITTED);
  // Department: the person handling it (or the person in charge, or anyone while it is unclaimed)
  const canReply = chatOpen && (work.canWork || work.canOverride);

  const send = async (e) => {
    e.preventDefault();
    if (!text.trim()) {
      setError('Write a message first');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await complaintApi.respond(c._id, text.trim());
      setText('');
      toast('Message sent. The complainant gets a notification on their phone.');
      onSent();
    } catch (err) {
      setError(err.fieldErrors?.message || err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="card" aria-labelledby="responses">
      <div className="card-head">
        <h2 id="responses">Messages</h2>
        <span className="small muted">Chat with the complainant. They read and reply in the mobile app.</span>
      </div>
      <div className="card-pad stack" style={{ gap: 20 }}>
        {c.responses.length === 0 ? (
          <p className="small subtle">No messages yet.</p>
        ) : (
          <div className="responses">
            {c.responses.map((r) => {
              // Messages written by the student/staff member who submitted the complaint
              const fromComplainant = ['student', 'staff'].includes(r.by?.role);
              return (
                <div className={`response${fromComplainant ? ' from-complainant' : ''}`} key={r._id}>
                  <span className={`avatar${fromComplainant ? '' : ' brand'}`} aria-hidden>{initials(r.by?.name)}</span>
                  <div className="response-body">
                    <div className="spread" style={{ gap: 8 }}>
                      <strong className="small">
                        {r.by?.name}
                        {fromComplainant && <span className="pill pill-off" style={{ marginLeft: 8 }}>Complainant</span>}
                      </strong>
                      <span className="xs subtle" title={formatDateTime(r.at)}>{timeAgo(r.at)}</span>
                    </div>
                    <p className="prose" style={{ marginTop: 6 }}>{r.message}</p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
        {!canReply && [STATUS.CLOSED, STATUS.REJECTED].includes(c.status) && (
          <p className="small subtle">The chat is closed because this complaint is {c.status.toLowerCase()}.</p>
        )}
        {chatOpen && !canReply && (
          <p className="small subtle">Only {c.handledBy?.name || 'the staff member handling it'} can write to the complainant.</p>
        )}
        {canReply && (
          <form onSubmit={send} className="stack" style={{ gap: 10 }}>
            <Field label="Write to the complainant" error={error}>
              <textarea
                className="textarea"
                value={text}
                maxLength={2000}
                onChange={(e) => setText(e.target.value)}
                placeholder="e.g. A technician has been scheduled to inspect the unit tomorrow."
              />
            </Field>
            <div className="row" style={{ justifyContent: 'flex-end' }}>
              <Button type="submit" loading={busy}><Send size={16} aria-hidden /> Send message</Button>
            </div>
          </form>
        )}
      </div>
    </section>
  );
}
