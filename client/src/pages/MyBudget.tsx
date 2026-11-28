import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, errMsg } from '../api';
import { AlertBanner, BudgetMeter, Empty, ErrorNote, Spinner, Stat, StatusBadge } from '../components/ui';
import { inr } from '../lib/format';
import type { TripWithSummary } from '../types';

export default function MyBudget() {
  const [trips, setTrips] = useState<TripWithSummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api.get<{ trips: TripWithSummary[] }>('/trips')
      .then((r) => setTrips(r.trips))
      .catch((e) => setError(errMsg(e)));
  }, []);

  if (error) return <ErrorNote message={error} />;
  if (!trips) return <Spinner />;

  const open = trips.filter((t) => t.status !== 'completed');
  const sum = (f: (t: TripWithSummary) => number) => open.reduce((s, t) => s + f(t), 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-extrabold">My budget</h1>
        <p className="mt-1 text-muted">Money across the trips you are planning or on right now.</p>
      </div>

      {open.length === 0 ? (
        <Empty title="No open trips">Plan a trip from <Link to="/" className="font-semibold text-lagoon-700 underline">Explore</Link> to start tracking a budget.</Empty>
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-3">
            <Stat label="Total budget" value={inr(sum((t) => t.summary.allocated))} />
            <Stat label="Spent so far" value={inr(sum((t) => t.summary.actual))} />
            <Stat label="Left" value={inr(sum((t) => t.summary.remaining))} sub={`${inr(sum((t) => t.summary.unpaidCommitments))} booked but unpaid`} />
          </div>
          <div className="space-y-4">
            {open.map((t) => (
              <Link key={t.id} to={`/trips/${t.id}/budget`} className="card block transition hover:shadow-glow">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-lg font-bold">{t.destination}</h2>
                  <StatusBadge status={t.status} />
                </div>
                <BudgetMeter s={t.summary} />
                <div className="mt-4"><AlertBanner s={t.summary} /></div>
              </Link>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
