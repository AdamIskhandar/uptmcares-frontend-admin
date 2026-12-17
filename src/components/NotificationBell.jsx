import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Bell } from 'lucide-react';
import { notificationApi } from '../api/services';
import { timeAgo } from '../utils/format';
import { Spinner } from './ui';

const POLL_MS = 30000; // check for new notifications every 30 seconds

export default function NotificationBell() {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState(null);
  const [unread, setUnread] = useState(0);
  const ref = useRef(null);
  const navigate = useNavigate();
  const location = useLocation();

  const load = useCallback(async () => {
    try {
      const res = await notificationApi.list({ limit: 6 });
      setItems(res.data);
      setUnread(res.meta?.unreadCount ?? 0);
    } catch {
      /* the bell is not critical; keep the last known state */
    }
  }, []);

  useEffect(() => {
    load();
    const t = setInterval(load, POLL_MS);
    // Other pages (e.g. Notifications) tell the bell to refresh
    window.addEventListener('notifications:changed', load);
    return () => {
      clearInterval(t);
      window.removeEventListener('notifications:changed', load);
    };
  }, [load]);

  useEffect(() => setOpen(false), [location.pathname]);

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false);
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const openItem = async (n) => {
    setOpen(false);
    if (!n.isRead) {
      notificationApi.markRead(n._id).then(load).catch(() => {});
    }
    if (n.complaint?._id) navigate(`/complaints/${n.complaint._id}`);
  };

  const markAll = async () => {
    await notificationApi.markAllRead().catch(() => {});
    load();
    window.dispatchEvent(new Event('notifications:changed'));
  };

  return (
    <div style={{ position: 'relative' }} ref={ref}>
      <button
        type="button"
        className="icon-btn"
        aria-label={unread ? `Notifications, ${unread} unread` : 'Notifications'}
        aria-expanded={open}
        onClick={() => {
          setOpen((o) => !o);
          if (!open) load();
        }}
      >
        <Bell size={20} strokeWidth={1.8} />
        {unread > 0 && <span className="badge-dot">{unread > 99 ? '99+' : unread}</span>}
      </button>

      {open && (
        <div className="popover" role="dialog" aria-label="Notifications">
          <div className="popover-head">
            <strong>Notifications</strong>
            {unread > 0 && (
              <button type="button" className="btn-link small" onClick={markAll}>Mark all as read</button>
            )}
          </div>
          <div style={{ maxHeight: 380, overflowY: 'auto' }}>
            {items === null ? (
              <div className="loading" style={{ padding: 24 }}><Spinner /></div>
            ) : items.length === 0 ? (
              <p className="muted small" style={{ padding: 24, textAlign: 'center' }}>You have no notifications yet.</p>
            ) : (
              items.map((n) => (
                <button type="button" key={n._id} className={`notif${n.isRead ? '' : ' unread'}`} onClick={() => openItem(n)}>
                  <span className={`notif-dot${n.isRead ? ' read' : ''}`} aria-hidden />
                  <span style={{ minWidth: 0 }}>
                    <div className="notif-title">{n.title}</div>
                    <div className="notif-msg">{n.message}</div>
                    <div className="xs subtle" style={{ marginTop: 4 }}>{timeAgo(n.createdAt)}</div>
                  </span>
                </button>
              ))
            )}
          </div>
          <div style={{ padding: 12, textAlign: 'center' }}>
            <Link to="/notifications" className="btn-link small">View all notifications</Link>
          </div>
        </div>
      )}
    </div>
  );
}
