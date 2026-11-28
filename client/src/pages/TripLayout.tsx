import { useCallback, useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate, useParams } from 'react-router-dom';
import { api, errMsg } from '../api';
import { AlertBanner, BudgetMeter, Empty, ErrorNote, Spinner, Stat, StatusBadge } from '../components/ui';
import { inr } from '../lib/format';
import type { Summary, Trip } from '../types';
import type { TripCtx } from '../lib/tripContext';

type TS = { trip: Trip; summary: Summary };

const TABS = [
  { to: '', label: 'Plan', end: true },
  { to: 'budget', label: 'Budget', end: false },
  { to: 'bookings', label: 'Bookings', end: false },
  { to: 'report', label: 'Report', end: false },
];

export default function TripLayout() {
  const { tripId } = useParams();
  const navigate = useNavigate();
  const [trip, setTrip] = useState<Trip | null>(null);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [missing, setMissing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const reload = useCallback(async () => {
    try {
      const r = await api.get<{ trip: Trip; summary: Summary }>(`/trips/${tripId}`);
      setTrip(r.trip);
      setSummary(r.summary);
    } catch {
      setMissing(true);
    }
  }, [tripId]);

  useEffect(() => {
    setTrip(null); setSummary(null); setMissing(false); setError(null);
    reload();
  }, [reload]);

  async function run(fn: () => Promise<unknown>) {
    setBusy(true); setError(null);
    try { await fn(); } catch (e) { setError(errMsg(e)); } finally { setBusy(false); }
  }

  const apply = (r: { trip: Trip; summary: Summary }) => { setTrip(r.trip); setSummary(r.summary); };

  if (missing) {
    return (
      <Empty title="We could not find this trip">
        It may have been deleted. <Link to="/trips" className="font-semibold text-lagoon-700 underline">Back to my trips</Link>
      </Empty>
    );
  }
  if (!trip || !summary) return <Spinner label="Opening your trip" />;

  const ctx: TripCtx = { trip, summary, setTrip, setSummary, reload };
  const completed = trip.status === 'completed';

  return (
    <div className="space-y-6">
      <div className="card space-y-5 !p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-3xl font-extrabold">{trip.destination}</h1>
              <StatusBadge status={trip.status} />
            </div>
            <p className="mt-1 text-sm text-muted">
              {trip.reopenCount > 0 ? `Reopened ${trip.reopenCount} time${trip.reopenCount === 1 ? '' : 's'}. ` : ''}
              Costs on the Plan tab are estimates. Spending is what you record.
            </p>
          </div>
          <div className="flex flex-wrap gap-2 no-print">
            {trip.status === 'planning' && (
              <button className="btn-soft" disabled={busy} onClick={() => run(async () => apply(await api.patch<TS>(`/trips/${trip.id}`, { status: 'active' })))}>
                Start trip
              </button>
            )}
            {!completed && (
              <button className="btn-primary" disabled={busy} onClick={() => {
                if (!confirm('Mark this trip as completed? It becomes read-only until you reopen it.')) return;
                run(async () => { apply(await api.post<TS>(`/trips/${trip.id}/complete`)); navigate(`/trips/${trip.id}/report`); });
              }}>Complete trip</button>
            )}
            {completed && (
              <button className="btn-soft" disabled={busy} onClick={() => run(async () => apply(await api.post<TS>(`/trips/${trip.id}/reopen`)))}>
                Reopen trip
              </button>
            )}
            {trip.status === 'planning' && (
              <button className="btn-danger" disabled={busy} onClick={() => {
                if (!confirm('Delete this trip and everything saved in it? This cannot be undone.')) return;
                run(async () => { await api.del(`/trips/${trip.id}`); navigate('/trips'); });
              }}>Delete</button>
            )}
          </div>
        </div>

        <ErrorNote message={error} />
        {completed && (
          <p className="rounded-xl bg-lagoon-100 px-4 py-3 text-sm text-lagoon-700" role="status">
            This trip is completed and read-only. Reopen it if you need to add or correct something.
          </p>
        )}

        <div className="grid gap-3 sm:grid-cols-3">
          <Stat label="Budget" value={inr(summary.allocated)} />
          <Stat label="Spent" value={inr(summary.actual)} />
          <Stat label="Left" value={inr(summary.remaining)}
            sub={summary.unpaidCommitments > 0 ? `${inr(summary.projectedRemaining)} after unpaid bookings` : undefined} />
        </div>
        <BudgetMeter s={summary} />
        <AlertBanner s={summary} />
      </div>

      <nav aria-label="Trip sections" className="flex gap-1 overflow-x-auto no-print">
        {TABS.map((t) => (
          <NavLink key={t.label} to={t.to} end={t.end} className={({ isActive }) => `tab ${isActive ? 'tab-active' : ''}`}>
            {t.label}
          </NavLink>
        ))}
      </nav>

      <Outlet context={ctx} />
    </div>
  );
}
