import type { ReactNode } from 'react';
import { ALERT, STATUS_LABEL, STATUS_STYLE, alertMessage, inr } from '../lib/format';
import type { Summary, TripStatus } from '../types';

export function Field({ label, error, hint, htmlFor, children }: {
  label: string; error?: string; hint?: string; htmlFor?: string; children: ReactNode;
}) {
  return (
    <div>
      <label className="label" htmlFor={htmlFor}>{label}</label>
      {children}
      {hint && !error && <p className="mt-1 text-xs text-muted">{hint}</p>}
      {error && <p className="mt-1 text-xs font-medium text-rose-700" role="alert">{error}</p>}
    </div>
  );
}

export function ErrorNote({ message }: { message?: string | null }) {
  if (!message) return null;
  return (
    <p role="alert" className="rounded-xl border border-rose-200 bg-rose-100/70 px-3.5 py-2.5 text-sm text-rose-700">
      {message}
    </p>
  );
}

export function Spinner({ label = 'Loading' }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-3 py-16 text-sm text-muted" role="status">
      <span className="h-5 w-5 animate-spin rounded-full border-2 border-lagoon-200 border-t-lagoon-600" />
      {label}
    </div>
  );
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="card text-center">
      <h3 className="text-base font-semibold">{title}</h3>
      {children && <div className="mt-2 text-sm text-muted">{children}</div>}
    </div>
  );
}

export function StatusBadge({ status }: { status: TripStatus }) {
  return <span className={`chip ${STATUS_STYLE[status]}`}>{STATUS_LABEL[status]}</span>;
}

export function Estimated() {
  return <span className="chip bg-lilac-100 text-lagoon-700">Estimate</span>;
}

export function Stat({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="rounded-xl bg-white/70 px-4 py-3 ring-1 ring-white/80">
      <p className="text-xs font-medium text-muted">{label}</p>
      <p className="mt-0.5 text-lg font-bold tracking-tight">{value}</p>
      {sub && <p className="text-xs text-muted">{sub}</p>}
    </div>
  );
}

// The signature element: a glossy glass tube. Solid = money spent, striped = unpaid bookings.
export function BudgetMeter({ s, compact = false }: { s: Summary; compact?: boolean }) {
  const alloc = Math.max(s.allocated, 1);
  const actualPct = Math.min(100, Math.max(0, (s.actual / alloc) * 100));
  const commitPct = Math.min(100 - actualPct, Math.max(0, (s.unpaidCommitments / alloc) * 100));
  const a = ALERT[s.alertLevel];
  return (
    <div>
      <div
        role="img"
        aria-label={`${inr(s.actual)} spent of ${inr(s.allocated)}. ${inr(s.unpaidCommitments)} in unpaid bookings.`}
        className={`relative overflow-hidden rounded-full bg-white/80 shadow-inner ring-1 ring-lagoon-100 ${compact ? 'h-2.5' : 'h-5'}`}
      >
        <div className={`absolute inset-y-0 left-0 rounded-full bg-gradient-to-r ${a.bar}`} style={{ width: `${actualPct}%` }} />
        {commitPct > 0 && (
          <div className="bar-stripes absolute inset-y-0" style={{ left: `${actualPct}%`, width: `${commitPct}%` }} />
        )}
        {!compact && <div className="pointer-events-none absolute inset-x-2 top-0.5 h-1.5 rounded-full bg-white/60" />}
      </div>
      {!compact && (
        <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-muted">
          <span className="inline-flex items-center gap-1.5"><i className={`h-2.5 w-2.5 rounded-full bg-gradient-to-r ${a.bar}`} />Spent</span>
          <span className="inline-flex items-center gap-1.5"><i className="bar-stripes h-2.5 w-2.5 rounded-full" />Booked, not yet paid</span>
          <span className="inline-flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-full bg-white ring-1 ring-lagoon-200" />Still free</span>
        </div>
      )}
    </div>
  );
}

export function AlertBanner({ s }: { s: Summary }) {
  const a = ALERT[s.alertLevel];
  return (
    <div className={`flex flex-wrap items-center gap-3 rounded-xl px-4 py-3 text-sm ${a.chip}`} role="status">
      <span className="font-bold">{a.label}</span>
      <span>{alertMessage(s)}</span>
    </div>
  );
}
