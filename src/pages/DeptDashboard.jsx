import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Inbox } from 'lucide-react';
import { dashboardApi } from '../api/services';
import useApi from '../hooks/useApi';
import { useAuth } from '../context/AuthContext';
import { PageHeader } from '../components/Layout';
import { EmptyState, ErrorState, Loading, Stars, StatusBadge } from '../components/ui';
import { formatDate, formatDays, plural } from '../utils/format';

export default function DeptDashboard() {
  const { user } = useAuth();
  const { data, loading, error, reload } = useApi(() => dashboardApi.department(), []);

  return (
    <>
      <PageHeader title={user?.department?.name || 'Department dashboard'} sub="Complaints assigned to your department" />
      <div className="content">
        {loading && !data ? (
          <Loading />
        ) : error ? (
          <div className="card"><ErrorState error={error} onRetry={reload} /></div>
        ) : (
          <Body data={data} />
        )}
      </div>
    </>
  );
}

function Body({ data }) {
  const [sort, setSort] = useState('oldest');
  const list = useMemo(() => {
    const items = [...data.needsAction];
    return sort === 'oldest' ? items : items.reverse();
  }, [data.needsAction, sort]);

  return (
    <>
      <section className="stats" aria-label="Summary">
        <Link to="/complaints?status=Assigned" className="stat">
          <span className="stat-label">New, not started</span>
          <span className="stat-value">{data.notStarted}</span>
        </Link>
        <Link to="/complaints?status=In%20Progress" className="stat">
          <span className="stat-label">In Progress</span>
          <span className="stat-value">{data.inProgress}</span>
        </Link>
        <div className={`stat${data.overdue ? ' warn' : ''}`}>
          <span className="stat-label">Overdue (over {data.overdueAfterDays} days)</span>
          <span className="stat-value">{data.overdue}</span>
        </div>
        <Link to="/complaints?status=Resolved" className="stat">
          <span className="stat-label">Resolved this month</span>
          <span className="stat-value">{data.resolvedThisMonth}</span>
        </Link>
      </section>

      <section className="card" aria-labelledby="action">
        <div className="card-head">
          <h2 id="action">Needs your action</h2>
          <label className="row small muted" style={{ gap: 8 }}>
            Sort
            <select className="select" style={{ width: 'auto', minHeight: 36 }} value={sort} onChange={(e) => setSort(e.target.value)}>
              <option value="oldest">Oldest first</option>
              <option value="newest">Newest first</option>
            </select>
          </label>
        </div>
        {list.length === 0 ? (
          <EmptyState icon={Inbox} title="No assigned complaints">
            New complaints routed to your department will appear here.
          </EmptyState>
        ) : (
          <ul className="list">
            {list.map((c) => (
              <li key={c._id}>
                <Link to={`/complaints/${c._id}`} className="list-item">
                  <div className="grow">
                    <div className="title">{c.title}</div>
                    <div className="cell-sub">
                      {c.complaintNo}
                      {c.location ? ` · ${c.location}` : ''} · Assigned {formatDate(c.assignedAt)}
                    </div>
                  </div>
                  <div className="row" style={{ gap: 8, justifyContent: 'flex-end' }}>
                    {c.overdue && <span className="pill pill-danger">Overdue</span>}
                    <StatusBadge status={c.status} />
                  </div>
                  <span className="small muted" style={{ width: 70, textAlign: 'right' }}>
                    {c.ageDays === 0 ? 'Today' : plural(c.ageDays, 'day')}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card" aria-labelledby="resolved">
        <div className="card-head">
          <h2 id="resolved">Recently resolved</h2>
        </div>
        {!data.recentlyResolved?.length ? (
          <EmptyState icon={CheckCircle2} title="Nothing resolved yet">Complaints you resolve will be listed here.</EmptyState>
        ) : (
          <ul className="list">
            {data.recentlyResolved.map((c) => (
              <li key={c._id}>
                <Link to={`/complaints/${c._id}`} className="list-item">
                  <div className="grow">
                    <div className="title">{c.title}</div>
                    <div className="cell-sub">
                      {c.complaintNo}
                      {c.resolutionDays != null ? ` · Resolved in ${formatDays(c.resolutionDays)}` : ''}
                    </div>
                  </div>
                  {c.feedback?.rating ? (
                    <span className="row small muted" style={{ gap: 6 }}>Rating <Stars rating={c.feedback.rating} /></span>
                  ) : (
                    <span className="small subtle">Waiting for rating</span>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
