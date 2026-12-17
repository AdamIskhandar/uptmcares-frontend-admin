import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Inbox, Search, X } from 'lucide-react';
import { categoryApi, complaintApi, departmentApi } from '../api/services';
import useApi from '../hooks/useApi';
import { useAuth } from '../context/AuthContext';
import { PageHeader } from '../components/Layout';
import { EmptyState, ErrorState, Pagination, StatusBadge, useDebounced } from '../components/ui';
import { ROLE_LABELS, STAFF_TYPE_LABELS, STATUS, STATUS_ORDER } from '../utils/constants';
import { formatDate } from '../utils/format';

const PAGE_SIZE = 10;

export default function Complaints() {
  const { isAdmin, user } = useAuth();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();

  // Filters live in the URL, so a filtered list can be bookmarked or opened from the dashboard
  const status = params.get('status') || '';
  const category = params.get('category') || '';
  const department = params.get('department') || '';
  const sort = params.get('sort') || '';
  // Department staff: '' everyone's, 'me' the ones I am handling, 'none' nobody has claimed yet,
  // or a staff id (opened from My team), with their name in ?staff= for the label
  const handler = isAdmin ? '' : params.get('handler') || '';
  const staffName = params.get('staff') || '';
  const oneStaff = Boolean(handler) && !['me', 'none'].includes(handler);
  const page = Number(params.get('page')) || 1;
  const [search, setSearch] = useState(params.get('search') || '');
  const q = useDebounced(search.trim());

  const update = (changes) => {
    const next = new URLSearchParams(params);
    Object.entries(changes).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
    if (!('page' in changes)) next.delete('page');
    setParams(next, { replace: true });
  };

  // Keep the search in the URL too (and go back to page 1 when it changes)
  useEffect(() => {
    if (q !== (params.get('search') || '')) update({ search: q });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  const { data, meta, loading, error, reload } = useApi(
    () => complaintApi.list({ status, category, department, handler, sort, search: q, page, limit: PAGE_SIZE }),
    [status, category, department, handler, sort, q, page]
  );
  const { data: categories } = useApi(() => categoryApi.list(true), []);
  const { data: departments } = useApi(() => (isAdmin ? departmentApi.list(true) : Promise.resolve({ data: [] })), [isAdmin]);

  // Departments never see Submitted complaints, because they are not assigned yet
  const tabs = useMemo(() => {
    const statuses = isAdmin ? STATUS_ORDER : STATUS_ORDER.filter((s) => s !== STATUS.SUBMITTED);
    const counts = meta?.statusCounts || {};
    const all = statuses.reduce((sum, s) => sum + (counts[s] || 0), 0);
    return [{ value: '', label: 'All', count: all }, ...statuses.map((s) => ({ value: s, label: s, count: counts[s] || 0 }))];
  }, [isAdmin, meta]);

  const hasFilters = Boolean(category || department || handler || q);
  const clearFilters = () => {
    setSearch('');
    update({ category: '', department: '', handler: '', staff: '', search: '' });
  };

  return (
    <>
      <PageHeader
        title={isAdmin ? 'All complaints' : 'Assigned complaints'}
        sub={isAdmin ? 'Review, categorize and assign incoming complaints' : 'Complaints routed to your department'}
      />
      <div className="content">
        <section className="card">
          <div className="tabs" role="tablist" aria-label="Filter by status">
            {tabs.map((t) => (
              <button
                key={t.label}
                type="button"
                role="tab"
                className="tab"
                aria-selected={status === t.value}
                onClick={() => update({ status: t.value })}
              >
                {t.label}
                {meta && <span className="n">{t.count}</span>}
              </button>
            ))}
          </div>

          {!isAdmin && (
            <div className="filters" style={{ paddingBottom: 0 }}>
              <div className="segmented" role="group" aria-label="Whose complaints">
                {[
                  { value: '', label: 'Everyone' },
                  { value: 'me', label: 'Mine' },
                  { value: 'none', label: 'Not claimed' },
                ].map((o) => (
                  <button key={o.label} type="button" aria-pressed={!oneStaff && handler === o.value} onClick={() => update({ handler: o.value, staff: '' })}>
                    {o.label}
                  </button>
                ))}
              </div>
              {oneStaff && (
                <span className="filter-chip">
                  Handled by <strong>{staffName || 'this staff member'}</strong>
                  <button type="button" aria-label="Show everyone's complaints" onClick={() => update({ handler: '', staff: '' })}>
                    <X size={14} aria-hidden />
                  </button>
                </span>
              )}
            </div>
          )}

          <div className="filters">
            <div className="field grow">
              <label htmlFor="search" className="sr-only">Search</label>
              <div className="input-icon">
                <Search size={18} aria-hidden />
                <input
                  id="search"
                  className="input"
                  type="search"
                  placeholder="Search by title, complaint number or location"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
            </div>
            <label className="sr-only" htmlFor="f-cat">Category</label>
            <select id="f-cat" className="select" value={category} onChange={(e) => update({ category: e.target.value })}>
              <option value="">All categories</option>
              {categories?.map((c) => (
                <option key={c._id} value={c._id}>{c.name}{c.isActive ? '' : ' (inactive)'}</option>
              ))}
            </select>
            {isAdmin && (
              <>
                <label className="sr-only" htmlFor="f-dept">Department</label>
                <select id="f-dept" className="select" value={department} onChange={(e) => update({ department: e.target.value })}>
                  <option value="">All departments</option>
                  <option value="unassigned">Not assigned</option>
                  {departments?.map((d) => (
                    <option key={d._id} value={d._id}>{d.name}</option>
                  ))}
                </select>
              </>
            )}
            <label className="sr-only" htmlFor="f-sort">Sort</label>
            <select id="f-sort" className="select" value={sort} onChange={(e) => update({ sort: e.target.value })}>
              <option value="">Newest first</option>
              <option value="oldest">Oldest first</option>
            </select>
          </div>

          {error ? (
            <ErrorState error={error} onRetry={reload} />
          ) : !loading && data?.length === 0 ? (
            <EmptyState
              icon={Inbox}
              title={hasFilters || status ? 'No complaints match these filters' : 'No complaints yet'}
              action={hasFilters && <button type="button" className="btn btn-secondary" onClick={clearFilters}>Clear filters</button>}
            />
          ) : (
            <div className="table-wrap" aria-busy={loading}>
              <table className="table">
                <thead>
                  <tr>
                    <th scope="col">Complaint</th>
                    <th scope="col">Category</th>
                    <th scope="col">Complainant</th>
                    <th scope="col">{isAdmin ? 'Department' : 'Handled by'}</th>
                    <th scope="col">Status</th>
                    <th scope="col">Submitted</th>
                  </tr>
                </thead>
                <tbody style={{ opacity: loading ? 0.5 : 1, transition: 'opacity .15s' }}>
                  {(data || []).map((c) => (
                    <tr key={c._id} className="clickable" onClick={() => navigate(`/complaints/${c._id}`)}>
                      <td style={{ maxWidth: 360 }}>
                        <Link to={`/complaints/${c._id}`} className="title-link" onClick={(e) => e.stopPropagation()}>
                          {c.title}
                        </Link>
                        <div className="cell-sub">{c.complaintNo}{c.location ? ` · ${c.location}` : ''}</div>
                      </td>
                      <td>{c.category?.name || <span className="subtle">Uncategorized</span>}</td>
                      <td>
                        {c.complainant?.name || '—'}
                        <div className="cell-sub">{STAFF_TYPE_LABELS[c.complainant?.staffType] || ROLE_LABELS[c.complainant?.role] || ''}</div>
                      </td>
                      {isAdmin ? (
                        <td>
                          {c.department?.name || <span className="subtle">Not assigned</span>}
                          {c.department && <div className="cell-sub">{c.handledBy?.name || 'Not claimed'}</div>}
                        </td>
                      ) : (
                        <td><Handler c={c} me={user?._id} /></td>
                      )}
                      <td><StatusBadge status={c.status} /></td>
                      <td style={{ whiteSpace: 'nowrap' }}>{formatDate(c.createdAt)}</td>
                    </tr>
                  ))}
                  {loading && !data && [1, 2, 3, 4].map((i) => (
                    <tr key={i}>
                      <td colSpan={6}><div className="skeleton" style={{ height: 20 }} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <Pagination meta={meta} noun="complaints" onPage={(p) => update({ page: String(p) })} />
        </section>
      </div>
    </>
  );
}

// Department view: who is handling it, "You", or "Not claimed" for open complaints nobody has taken
function Handler({ c, me }) {
  if (c.handledBy?._id === me) return <strong>You</strong>;
  if (c.handledBy?.name) return c.handledBy.name;
  return [STATUS.ASSIGNED, STATUS.IN_PROGRESS].includes(c.status) ? <span className="claim-free">Not claimed</span> : <span className="subtle">—</span>;
}
