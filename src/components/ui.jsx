// Small shared UI pieces used across pages.
import { cloneElement, isValidElement, useEffect, useId, useRef, useState } from 'react';
import { AlertCircle, Check, ChevronLeft, ChevronRight, Inbox, Star, X } from 'lucide-react';
import { PASSWORD_RULES } from '../utils/constants';

export function StatusBadge({ status }) {
  const cls = `status status-${String(status).toLowerCase().replace(/\s+/g, '-')}`;
  return <span className={cls}>{status}</span>;
}

export function Spinner({ small }) {
  return <span className={small ? 'spinner sm' : 'spinner'} role="status" aria-label="Loading" />;
}

export function Loading() {
  return (
    <div className="loading">
      <Spinner />
    </div>
  );
}

export function EmptyState({ icon: Icon = Inbox, title, children, action }) {
  return (
    <div className="empty">
      <div className="empty-icon">
        <Icon size={24} aria-hidden />
      </div>
      <h3>{title}</h3>
      {children && <p>{children}</p>}
      {action && <div style={{ marginTop: 8 }}>{action}</div>}
    </div>
  );
}

export function ErrorState({ error, onRetry }) {
  return (
    <div className="empty">
      <div className="empty-icon" style={{ background: '#fef2f2', color: '#b91c1c' }}>
        <AlertCircle size={24} aria-hidden />
      </div>
      <h3>Could not load this page</h3>
      <p>{error?.message || 'Something went wrong.'}</p>
      {onRetry && (
        <button type="button" className="btn btn-secondary" onClick={() => onRetry()} style={{ marginTop: 8 }}>
          Try again
        </button>
      )}
    </div>
  );
}

export function Button({ loading, children, className = 'btn-primary', ...props }) {
  return (
    <button type="button" className={`btn ${className}`} disabled={loading || props.disabled} {...props}>
      {loading && <Spinner small />}
      {children}
    </button>
  );
}

// A labelled form field. Pass the input as the child; id and aria wiring are added for you.
export function Field({ label, hint, error, children, optional }) {
  const id = useId();
  const child = typeof children === 'function' ? children({ id, invalid: Boolean(error) }) : children;
  return (
    <div className="field">
      {label && (
        <label htmlFor={id}>
          {label} {optional && <span className="subtle" style={{ fontWeight: 500 }}>(optional)</span>}
        </label>
      )}
      {typeof children === 'function' ? child : <FieldChild id={id} error={error}>{child}</FieldChild>}
      {hint && !error && <span className="hint">{hint}</span>}
      {error && <span className="error" role="alert">{error}</span>}
    </div>
  );
}

function FieldChild({ id, error, children }) {
  // Give the single input element the label's id
  if (!isValidElement(children)) return children;
  return cloneElement(children, { id, 'aria-invalid': error ? 'true' : undefined });
}

export function PasswordInput({ id, value, onChange, autoComplete = 'current-password', invalid, ...rest }) {
  const [show, setShow] = useState(false);
  return (
    <div className="pw-wrap">
      <input
        id={id}
        className="input"
        type={show ? 'text' : 'password'}
        value={value}
        onChange={onChange}
        autoComplete={autoComplete}
        aria-invalid={invalid ? 'true' : undefined}
        {...rest}
      />
      <button type="button" className="pw-toggle" onClick={() => setShow((s) => !s)} aria-pressed={show}>
        {show ? 'Hide' : 'Show'}
      </button>
    </div>
  );
}

export function PasswordRules({ value }) {
  return (
    <ul className="rules" aria-label="Password requirements">
      {PASSWORD_RULES.map((r) => {
        const ok = r.test(value);
        return (
          <li key={r.label} className={ok ? 'ok' : ''}>
            {ok ? <Check size={14} aria-hidden /> : <span aria-hidden style={{ width: 14, textAlign: 'center' }}>•</span>}
            {r.label}
            <span className="sr-only">{ok ? ' (met)' : ' (not met)'}</span>
          </li>
        );
      })}
    </ul>
  );
}

export const passwordIsValid = (p) => PASSWORD_RULES.every((r) => r.test(p));

export function Modal({ title, description, onClose, children, footer, size }) {
  const ref = useRef(null);
  const titleId = useId();

  useEffect(() => {
    const prev = document.activeElement;
    const first = ref.current?.querySelector('input, select, textarea, button:not(.modal-close)');
    first?.focus();
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
      prev?.focus?.();
    };
  }, [onClose]);

  return (
    <div className="backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby={titleId} ref={ref} style={size ? { maxWidth: size } : undefined}>
        <div className="modal-head">
          <div>
            <h2 id={titleId}>{title}</h2>
            {description && <p className="muted small" style={{ marginTop: 4 }}>{description}</p>}
          </div>
          <button type="button" className="icon-btn-plain modal-close" onClick={onClose} aria-label="Close">
            <X size={20} />
          </button>
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-foot">{footer}</div>}
      </div>
    </div>
  );
}

export function ConfirmDialog({ title, children, confirmLabel, danger, loading, onConfirm, onClose }) {
  return (
    <Modal
      title={title}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <Button className={danger ? 'btn-danger' : 'btn-primary'} loading={loading} onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      <p className="muted" style={{ fontSize: 14, lineHeight: 1.6 }}>{children}</p>
    </Modal>
  );
}

export function Pagination({ meta, onPage, noun = 'items' }) {
  if (!meta || !meta.total) return null;
  const { page, limit, total, totalPages } = meta;
  const from = (page - 1) * limit + 1;
  const to = Math.min(page * limit, total);
  return (
    <div className="pager">
      <span className="small muted">
        Showing {from}–{to} of {total} {noun}
      </span>
      <div className="row" style={{ gap: 8 }}>
        <button type="button" className="btn btn-secondary btn-sm" disabled={page <= 1} onClick={() => onPage(page - 1)}>
          <ChevronLeft size={16} aria-hidden /> Previous
        </button>
        <span className="small muted">Page {page} of {totalPages}</span>
        <button type="button" className="btn btn-secondary btn-sm" disabled={page >= totalPages} onClick={() => onPage(page + 1)}>
          Next <ChevronRight size={16} aria-hidden />
        </button>
      </div>
    </div>
  );
}

export function Stars({ rating }) {
  return (
    <span className="stars" aria-label={`${rating} of 5`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star key={n} size={16} className={n <= rating ? '' : 'off'} fill={n <= rating ? 'currentColor' : 'none'} aria-hidden />
      ))}
    </span>
  );
}

// Waits until typing pauses before updating, so search doesn't call the API on every key
export function useDebounced(value, ms = 350) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}
