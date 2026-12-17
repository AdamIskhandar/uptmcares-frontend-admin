import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, CheckCheck, Trash2 } from 'lucide-react';
import { notificationApi } from '../api/services';
import useApi from '../hooks/useApi';
import { useToast } from '../context/ToastContext';
import { PageHeader } from '../components/Layout';
import { ConfirmDialog, EmptyState, ErrorState, Loading, Pagination, StatusBadge } from '../components/ui';
import { formatDateTime, plural, timeAgo } from '../utils/format';

// Today / Yesterday / Earlier
const dayKey = (d) => new Date(d).toDateString();
function dayGroup(d) {
  if (dayKey(d) === dayKey(Date.now())) return 'Today';
  if (dayKey(d) === dayKey(Date.now() - 86400000)) return 'Yesterday';
  return 'Earlier';
}

export default function Notifications() {
  const toast = useToast();
  const navigate = useNavigate();
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [page, setPage] = useState(1);
  const [confirmClear, setConfirmClear] = useState(false);
  const [busy, setBusy] = useState(false);
  const { data, meta, loading, error, reload } = useApi(
    () => notificationApi.list({ unread: unreadOnly ? 'true' : '', page, limit: 15 }),
    [unreadOnly, page]
  );

  const changed = () => {
    reload(true);
    window.dispatchEvent(new Event('notifications:changed')); // refresh the bell badge
  };

  const open = async (n) => {
    if (!n.isRead) await notificationApi.markRead(n._id).catch(() => {});
    changed();
    if (n.complaint?._id) navigate(`/complaints/${n.complaint._id}`);
  };

  const markAll = async () => {
    try {
      await notificationApi.markAllRead();
      toast('All notifications marked as read.');
      changed();
    } catch (err) {
      toast(err.message, 'error');
    }
  };

  const remove = async (n) => {
    try {
      await notificationApi.remove(n._id);
      toast('Notification deleted.');
      // If that was the last one on this page, go back a page
      if (data.length === 1 && page > 1) setPage(page - 1);
      changed();
    } catch (err) {
      toast(err.message, 'error');
    }
  };

  const clearRead = async () => {
    setBusy(true);
    try {
      const res = await notificationApi.clearRead();
      toast(`${res.message}.`);
      setConfirmClear(false);
      setPage(1);
      changed();
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  const unread = meta?.unreadCount ?? 0;
  const read = meta?.readCount ?? 0;
  const groups = ['Today', 'Yesterday', 'Earlier']
    .map((title) => ({ title, items: (data || []).filter((n) => dayGroup(n.createdAt) === title) }))
    .filter((g) => g.items.length);

  return (
    <>
      <PageHeader title="Notifications" sub={unread ? `${unread} unread` : 'You are all caught up'}>
        {unread > 0 && (
          <button type="button" className="btn btn-secondary" onClick={markAll}>
            <CheckCheck size={16} aria-hidden /> Mark all as read
          </button>
        )}
        {read > 0 && (
          <button type="button" className="btn btn-danger-outline" onClick={() => setConfirmClear(true)}>
            <Trash2 size={16} aria-hidden /> Clear read
          </button>
        )}
      </PageHeader>
      <div className="content">
        <section className="card">
          <div className="tabs" role="tablist">
            <button type="button" role="tab" className="tab" aria-selected={!unreadOnly} onClick={() => { setUnreadOnly(false); setPage(1); }}>All</button>
            <button type="button" role="tab" className="tab" aria-selected={unreadOnly} onClick={() => { setUnreadOnly(true); setPage(1); }}>
              Unread {unread > 0 && <span className="n">{unread}</span>}
            </button>
          </div>
          {loading && !data ? (
            <Loading />
          ) : error ? (
            <ErrorState error={error} onRetry={reload} />
          ) : data.length === 0 ? (
            <EmptyState icon={Bell} title={unreadOnly ? 'No unread notifications' : 'No notifications yet'}>
              You are notified about new complaints, assignments, status changes, messages and feedback.
            </EmptyState>
          ) : (
            <div>
              {groups.map((g) => (
                <div key={g.title} role="group" aria-labelledby={`notif-day-${g.title}`}>
                  <h2 className="notif-day" id={`notif-day-${g.title}`}>{g.title}</h2>
                  {g.items.map((n) => (
                    <div key={n._id} className={`notif-row${n.isRead ? '' : ' unread'}`}>
                      <button type="button" className={`notif${n.isRead ? '' : ' unread'}`} style={{ padding: '16px 8px 16px 24px' }} onClick={() => open(n)}>
                        <span className={`notif-dot${n.isRead ? ' read' : ''}`} aria-hidden />
                        <span style={{ flex: 1, minWidth: 0 }}>
                          <span className="notif-title" style={{ display: 'block' }}>
                            {n.title}
                            {!n.isRead && <span className="sr-only"> (unread)</span>}
                          </span>
                          <span className="notif-msg" style={{ display: 'block' }}>{n.message}</span>
                        </span>
                        <span style={{ textAlign: 'right', flexShrink: 0 }}>
                          {n.complaint?.status && <StatusBadge status={n.complaint.status} />}
                          <span className="xs subtle" style={{ display: 'block', marginTop: 4 }} title={formatDateTime(n.createdAt)}>{timeAgo(n.createdAt)}</span>
                        </span>
                      </button>
                      <button
                        type="button"
                        className="notif-delete"
                        onClick={() => remove(n)}
                        aria-label={`Delete notification: ${n.title}`}
                        title="Delete"
                      >
                        <Trash2 size={17} aria-hidden />
                      </button>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          )}
          <Pagination meta={meta} noun="notifications" onPage={setPage} />
          {data?.length > 0 && (
            <p className="xs subtle" style={{ padding: '12px 24px 16px' }}>Notifications older than 90 days are removed automatically.</p>
          )}
        </section>
      </div>

      {confirmClear && (
        <ConfirmDialog
          title="Clear read notifications?"
          confirmLabel="Clear read"
          danger
          loading={busy}
          onConfirm={clearRead}
          onClose={() => setConfirmClear(false)}
        >
          {plural(read, 'read notification')} will be deleted. Unread notifications are kept.
        </ConfirmDialog>
      )}
    </>
  );
}
