import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, errFields, errMsg } from '../api';
import { ErrorNote, Field } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import type { Trip } from '../types';

const QUICK = [25000, 50000, 70000, 100000];

const TILES = [
  { title: 'Travel', text: 'Flights, trains and buses, with links to book on the provider site.' },
  { title: 'Stays', text: 'Hotels and homestays that fit the budget you set.' },
  { title: 'Food', text: 'Where to eat and what to try locally.' },
  { title: 'Local transport', text: 'Taxis, bike and car rentals once you arrive.' },
  { title: 'Places', text: 'Attractions and points of interest on a map.' },
  { title: 'Activities', text: 'Tours, treks and experiences at your destination.' },
];

export default function Explore() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [destination, setDestination] = useState('');
  const [budget, setBudget] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [fields, setFields] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  // Pick up a trip idea saved before the person signed in.
  useEffect(() => {
    if (!user) return;
    const raw = sessionStorage.getItem('wl_draft');
    if (!raw) return;
    try {
      const d = JSON.parse(raw);
      setDestination(d.destination ?? '');
      setBudget(d.budget ?? '');
    } catch { /* ignore */ }
    sessionStorage.removeItem('wl_draft');
  }, [user]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const amount = Number(budget.replace(/,/g, ''));
    const next: Record<string, string> = {};
    if (destination.trim().length < 2) next.destination = 'Enter where you want to go.';
    if (!Number.isFinite(amount) || amount <= 0) next.budget = 'Enter an approximate budget above 0.';
    setFields(next);
    if (Object.keys(next).length) return;

    if (!user) {
      sessionStorage.setItem('wl_draft', JSON.stringify({ destination: destination.trim(), budget }));
      navigate('/register');
      return;
    }
    setBusy(true);
    try {
      const r = await api.post<{ trip: Trip }>('/trips', { destination: destination.trim(), budget: amount });
      navigate(`/trips/${r.trip.id}`);
    } catch (err) {
      setError(errMsg(err));
      setFields(errFields(err));
      setBusy(false);
    }
  }

  return (
    <div className="space-y-12">
      <section className="grid items-center gap-8 md:grid-cols-2">
        <div>
          <h1 className="text-4xl font-extrabold leading-tight md:text-5xl">
            Where to, and how much can you spend?
          </h1>
          <p className="mt-4 max-w-md text-lg text-muted">
            Tell us both and we will lay out your options, estimate the cost, and keep track of what is left as you go.
          </p>
        </div>

        <form onSubmit={submit} className="card space-y-4 !p-6" noValidate>
          <Field label="Destination" htmlFor="destination" error={fields.destination}>
            <input id="destination" className="input" placeholder="For example, Ladakh" value={destination}
              onChange={(e) => setDestination(e.target.value)} autoComplete="off" />
          </Field>
          <Field label="Approximate budget (₹)" htmlFor="budget" error={fields.budget} hint="A rough number is fine. You can change it later.">
            <input id="budget" className="input" inputMode="decimal" placeholder="70,000" value={budget}
              onChange={(e) => setBudget(e.target.value)} />
          </Field>
          <div className="flex flex-wrap gap-2">
            {QUICK.map((q) => (
              <button type="button" key={q} className="chip bg-lagoon-100 text-lagoon-700 hover:bg-lagoon-200"
                onClick={() => setBudget(q.toLocaleString('en-IN'))}>
                ₹{q.toLocaleString('en-IN')}
              </button>
            ))}
          </div>
          <ErrorNote message={error} />
          <button className="btn-primary w-full" disabled={busy}>{busy ? 'Creating your trip' : 'Plan my trip'}</button>
          {!user && <p className="text-center text-xs text-muted">You will create a free account so your trip is saved.</p>}
        </form>
      </section>

      <section>
        <h2 className="text-xl font-bold">What your trip plan includes</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {TILES.map((t, i) => (
            <div key={t.title} className="card">
              <span className={`mb-3 block h-1.5 w-10 rounded-full ${['bg-lagoon-300', 'bg-mint-400', 'bg-peach-400', 'bg-lilac-400', 'bg-sun-400', 'bg-rose-400'][i]}`} />
              <h3 className="font-semibold">{t.title}</h3>
              <p className="mt-1 text-sm text-muted">{t.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="card flex flex-wrap items-center justify-between gap-4">
        <p className="max-w-2xl text-sm text-muted">
          Costs shown are estimates, not live prices. Booking links open the provider's own site, and Wanderlust only counts a
          booking once you report it with the real amount.
        </p>
        {user && <Link to="/trips" className="btn-soft">Go to my trips</Link>}
      </section>
    </div>
  );
}
