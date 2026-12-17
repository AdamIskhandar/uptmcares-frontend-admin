import { Link } from 'react-router-dom';
import { AlertTriangle, Inbox } from 'lucide-react';
import { dashboardApi } from '../api/services';
import useApi from '../hooks/useApi';
import { PageHeader } from '../components/Layout';
import { EmptyState, ErrorState, Loading, StatusBadge } from '../components/ui';
import { STATUS_ORDER } from '../utils/constants';
import { formatDate, formatToday, plural } from '../utils/format';

export default function AdminDashboard() {
  const { data, loading, error, reload } = useApi(() => dashboardApi.admin(), []);

  return (
    <>
      <PageHeader title="Dashboard" sub={formatToday()} />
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
  const maxCat = Math.max(1, ...data.byCategory.map((c) => c.total));

  return (
    <>
      {data.pendingAssignment > 0 && (
        <div className="alert alert-banner">
          <AlertTriangle size={22} color="#fbbf24" aria-hidden />
          <div>
            <strong style={{ fontSize: 15 }}>
              {plural(data.pendingAssignment, 'complaint is', 'complaints are')} waiting to be categorized and assigned
            </strong>
            <div className="small" style={{ color: 'var(--nav-ink)', marginTop: 2 }}>
              New submissions stay in the Submitted state until an administrator routes them.
            </div>
          </div>
          <Link to="/complaints?status=Submitted" className="btn btn-primary" style={{ background: 'var(--accent)', color: '#fff' }}>
            Review them
          </Link>
        </div>
      )}

      <section aria-label="Complaints by status" className="stats">
        {STATUS_ORDER.map((s) => (
          <Link key={s} to={`/complaints?status=${encodeURIComponent(s)}`} className="stat">
            <span className="stat-label"><StatusBadge status={s} /></span>
            <span className="stat-value">{data.byStatus[s] ?? 0}</span>
          </Link>
        ))}
      </section>

      <div className="grid-2">
        <section className="card" aria-labelledby="bycat">
          <div className="card-head">
            <h2 id="bycat">Complaints by category</h2>
            <span className="small muted">{plural(data.total, 'complaint')} in total</span>
          </div>
          {data.byCategory.length === 0 ? (
            <EmptyState title="No complaints yet" />
          ) : (
            <div className="hbars">
              {data.byCategory.map((c) => (
                <div className="hbar" key={c.category} title={`${c.category}: ${c.total}`}>
                  <span>{c.category}</span>
                  <span className="hbar-track"><span className="hbar-fill" style={{ display: 'block', width: `${(c.total / maxCat) * 100}%` }} /></span>
                  <span className="v">{c.total}</span>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="card" aria-labelledby="recent">
          <div className="card-head">
            <h2 id="recent">Recent complaints</h2>
            <Link to="/complaints" className="btn-link small">View all</Link>
          </div>
          {data.recent.length === 0 ? (
            <EmptyState icon={Inbox} title="No complaints yet">New complaints from the mobile app will appear here.</EmptyState>
          ) : (
            <ul className="list">
              {data.recent.map((c) => (
                <li key={c._id}>
                  <Link to={`/complaints/${c._id}`} className="list-item">
                    <div className="grow">
                      <div className="title">{c.title}</div>
                      <div className="cell-sub">{c.complaintNo} · {c.category?.name || 'Uncategorized'}</div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <StatusBadge status={c.status} />
                      <div className="cell-sub">{formatDate(c.createdAt)}</div>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
