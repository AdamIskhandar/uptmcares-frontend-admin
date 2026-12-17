import { useState } from 'react';
import { BarChart3, FileSpreadsheet, FileText } from 'lucide-react';
import { categoryApi, departmentApi, reportApi } from '../api/services';
import useApi from '../hooks/useApi';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';
import { PageHeader } from '../components/Layout';
import { Button, EmptyState, ErrorState, Loading } from '../components/ui';
import { formatDays } from '../utils/format';

// "2026-10" -> first and last day of that month, as the API expects (YYYY-MM-DD)
const monthStart = (m) => (m ? `${m}-01` : '');
const monthEnd = (m) => {
  if (!m) return '';
  const [y, mo] = m.split('-').map(Number);
  const last = new Date(y, mo, 0).getDate();
  return `${m}-${String(last).padStart(2, '0')}`;
};

// Admins: every department. Department accounts: their own department only (the API enforces this).
export default function Reports() {
  const toast = useToast();
  const { isAdmin, user } = useAuth();
  const [f, setF] = useState({ from: '', to: '', category: '', department: '' });
  const [exporting, setExporting] = useState('');
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const rangeError = f.from && f.to && f.from > f.to;

  const params = { from: monthStart(f.from), to: monthEnd(f.to), category: f.category, department: f.department };
  const { data, loading, error, reload } = useApi(
    () => (rangeError ? Promise.resolve({ data: null }) : reportApi.summary(params)),
    [f.from, f.to, f.category, f.department]
  );
  const { data: categories } = useApi(() => categoryApi.list(true), []);
  const { data: departments } = useApi(() => (isAdmin ? departmentApi.list(true) : Promise.resolve({ data: [] })), [isAdmin]);

  const download = async (format) => {
    setExporting(format);
    try {
      await reportApi.export(format, params);
      toast(`${format === 'pdf' ? 'PDF' : 'Excel'} report downloaded.`);
    } catch (err) {
      toast(err.message || 'Could not export the report.', 'error');
    } finally {
      setExporting('');
    }
  };

  const hasFilters = Object.values(f).some(Boolean);

  return (
    <>
      <PageHeader
        title="Reports"
        sub={isAdmin ? 'Complaint volume and resolution performance' : `${user?.department?.name || 'Your department'}: complaint volume and how your team resolved them`}
      >
        <Button className="btn-secondary" loading={exporting === 'pdf'} disabled={Boolean(exporting) || rangeError} onClick={() => download('pdf')}>
          <FileText size={18} aria-hidden /> Export PDF
        </Button>
        <Button className="btn-secondary" loading={exporting === 'xlsx'} disabled={Boolean(exporting) || rangeError} onClick={() => download('xlsx')}>
          <FileSpreadsheet size={18} aria-hidden /> Export Excel
        </Button>
      </PageHeader>
      <div className="content">
        <section className="card" aria-label="Report filters">
          <div className="filters">
            <div className="field">
              <label htmlFor="r-from">From</label>
              <input id="r-from" className="input" type="month" value={f.from} onChange={set('from')} aria-invalid={rangeError || undefined} />
            </div>
            <div className="field">
              <label htmlFor="r-to">To</label>
              <input id="r-to" className="input" type="month" value={f.to} onChange={set('to')} aria-invalid={rangeError || undefined} />
            </div>
            <div className="field">
              <label htmlFor="r-cat">Category</label>
              <select id="r-cat" className="select" value={f.category} onChange={set('category')}>
                <option value="">All categories</option>
                {categories?.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
              </select>
            </div>
            {isAdmin && (
            <div className="field">
              <label htmlFor="r-dept">Department</label>
              <select id="r-dept" className="select" value={f.department} onChange={set('department')}>
                <option value="">All departments</option>
                {departments?.map((d) => <option key={d._id} value={d._id}>{d.name}</option>)}
              </select>
            </div>
            )}
            {hasFilters && (
              <button type="button" className="btn btn-secondary" onClick={() => setF({ from: '', to: '', category: '', department: '' })}>
                Reset
              </button>
            )}
          </div>
          {rangeError && (
            <p className="error small" role="alert" style={{ color: 'var(--danger)', padding: '0 16px 16px' }}>
              The From month must be before or the same as the To month.
            </p>
          )}
        </section>

        {rangeError ? null : loading && !data ? (
          <Loading />
        ) : error ? (
          <div className="card"><ErrorState error={error} onRetry={reload} /></div>
        ) : data ? (
          <div className="stack" style={{ gap: 24, opacity: loading ? 0.6 : 1, transition: 'opacity .15s' }}>
            <Report data={data} />
          </div>
        ) : null}
      </div>
    </>
  );
}

function Report({ data }) {
  const { summary, byMonth, byCategory, byDepartment, byStaff } = data;
  // One department (a department account, or an admin who picked one): show each staff member instead
  const groups = byStaff || byDepartment;
  const groupLabel = byStaff ? 'Staff member' : 'Department';
  if (!summary.total) {
    return (
      <div className="card">
        <EmptyState icon={BarChart3} title="No complaints in this range">Try a wider date range or remove a filter.</EmptyState>
      </div>
    );
  }

  const maxMonth = Math.max(1, ...byMonth.map((m) => m.received));
  const cats = byCategory.filter((c) => c.received > 0).sort((a, b) => b.received - a.received);
  const maxCat = Math.max(1, ...cats.map((c) => c.received));

  return (
    <>
      <section className="stats" aria-label="Summary">
        <Kpi label="Total complaints" value={summary.total} />
        <Kpi label="Resolved" value={summary.resolved} />
        <Kpi label="Resolution rate" value={summary.resolutionRate != null ? `${summary.resolutionRate}%` : '—'} note="Rejected complaints are not counted" />
        <Kpi label="Average time to resolve" value={summary.avgResolutionDays != null ? formatDays(summary.avgResolutionDays) : '—'} small />
        <Kpi label="Still open" value={summary.open} />
        <Kpi label="Average rating" value={summary.avgRating != null ? `${summary.avgRating} / 5` : '—'} />
      </section>

      <div className="grid-2">
        <section className="card" aria-labelledby="per-month">
          <div className="card-head"><h2 id="per-month">Complaints received per month</h2></div>
          <div className="vchart">
            <div className="vbars">
              {byMonth.map((m) => (
                <div className="vbar-col" key={m.month} tabIndex={0} aria-label={`${m.label}: ${m.received} received, ${m.resolved} resolved`}>
                  <span className="vbar-val">{m.received}</span>
                  <div className="vbar" style={{ height: `${(m.received / maxMonth) * 85}%` }} />
                  <span className="tip">{m.label}: {m.received} received · {m.resolved} resolved</span>
                </div>
              ))}
            </div>
            <div className="vlabels" aria-hidden>
              {byMonth.map((m) => <span key={m.month}>{m.label.split(' ')[0]}</span>)}
            </div>
          </div>
        </section>

        <section className="card" aria-labelledby="per-cat">
          <div className="card-head"><h2 id="per-cat">By category</h2></div>
          <div className="hbars">
            {cats.map((c) => (
              <div className="hbar" key={c.id} title={`${c.name}: ${c.received} (${Math.round((c.received / summary.total) * 100)}%)`}>
                <span>{c.name}</span>
                <span className="hbar-track"><span className="hbar-fill" style={{ display: 'block', width: `${(c.received / maxCat) * 100}%` }} /></span>
                <span className="v">{c.received}</span>
              </div>
            ))}
          </div>
        </section>
      </div>

      <section className="card" aria-labelledby="per-dept">
        <div className="card-head">
          <h2 id="per-dept">Performance by {byStaff ? 'staff' : 'department'}</h2>
          {byStaff && <span className="small muted">Grouped by who handled each complaint</span>}
        </div>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th scope="col">{groupLabel}</th>
                <th scope="col" className="num">Received</th>
                <th scope="col" className="num">Resolved</th>
                <th scope="col" className="num">Open</th>
                <th scope="col" className="num">Rejected</th>
                <th scope="col" className="num">Avg time to resolve</th>
              </tr>
            </thead>
            <tbody>
              {groups.map((d) => (
                <tr key={d.id || d.name}>
                  <td style={{ fontWeight: 600 }}>{d.name}</td>
                  <td className="num">{d.received}</td>
                  <td className="num">{d.resolved}</td>
                  <td className="num">{d.open}</td>
                  <td className="num">{d.rejected}</td>
                  <td className="num">{d.avgResolutionDays != null ? formatDays(d.avgResolutionDays) : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}

function Kpi({ label, value, note, small }) {
  return (
    <div className="stat">
      <span className="stat-label">{label}</span>
      <span className="stat-value" style={small ? { fontSize: 24 } : undefined}>{value}</span>
      {note && <span className="stat-note">{note}</span>}
    </div>
  );
}
