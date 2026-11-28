import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, errMsg } from '../api';
import { BudgetMeter, Empty, ErrorNote, Spinner, StatusBadge } from '../components/ui';
import { fmtDate, inr } from '../lib/format';
import type { TripStatus, TripWithSummary } from '../types';

const FILTERS: { value: '' | TripStatus; label: string }[] = [
  { value: '', label: 'All' }, { value: 'planning', label: 'Planning' },
  { value: 'active', label: 'Active' }, { value: 'completed', label: 'Completed' },
];

export default function MyTrips() {
  const [trips, setTrips] = useState<TripWithSummary[] | null>(null);
  const [filter, setFilter] = useState<'' | TripStatus>('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setTrips(null);
    api.get<{ trips: TripWithSummary[] }>(`/trips${filter ? `?status=${filter}` : ''}`)
      .then((r) => setTrips(r.trips))
      .catch((e) => setError(errMsg(e)));
  }, [filter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold">My trips</h1>
          <p className="mt-1 text-muted">Open a trip to plan, track spending, or see its report.</p>
        </div>
        <Link to="/" className="btn-primary">Plan a new trip</Link>
      </div>

      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter trips">
        {FILTERS.map((f) => (
          <button key={f.value} role="tab" aria-selected={filter === f.value} onClick={() => setFilter(f.value)}
            className={`tab ${filter === f.value ? 'tab-active' : ''}`}>{f.label}</button>
        ))}
      </div>

      <ErrorNote message={error} />
      {!trips && !error && <Spinner />}
      {trips && trips.length === 0 && (
        <Empty title={filter ? 'No trips with this status' : 'No trips yet'}>
          <Link to="/" className="font-semibold text-lagoon-700 underline">Tell us where you want to go</Link> and we will set one up.
        </Empty>
      )}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {trips?.map((t) => (
          <Link key={t.id} to={`/trips/${t.id}`} className="card block transition hover:-translate-y-0.5 hover:shadow-glow">
            <div className="flex items-start justify-between gap-3">
              <h2 className="text-lg font-bold">{t.destination}</h2>
              <StatusBadge status={t.status} />
            </div>
            <p className="mt-0.5 text-xs text-muted">Created {fmtDate(t.createdAt)}</p>
            <div className="mt-4"><BudgetMeter s={t.summary} compact /></div>
            <div className="mt-3 flex justify-between text-sm">
              <span className="text-muted">{inr(t.summary.actual)} spent</span>
              <span className="font-semibold">{inr(t.summary.remaining)} left</span>
            </div>
            <p className="mt-1 text-xs text-muted">of {inr(t.summary.allocated)}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
