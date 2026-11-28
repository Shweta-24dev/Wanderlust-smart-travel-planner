import { useCallback, useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { api, errFields, errMsg } from '../api';
import DestinationMap from '../components/DestinationMap';
import { ErrorNote, Estimated, Field, Spinner } from '../components/ui';
import { CATEGORY_LABEL, TIER_LABEL, inr, toInputDate } from '../lib/format';
import { useTrip } from '../lib/tripContext';
import type { Comparison, Estimate, PlannedItem, RecCard, Summary, Trip } from '../types';

const ORDER = ['travel', 'accommodation', 'food', 'local_transport', 'places', 'activities'];

export default function TripPlan() {
  const { trip, setTrip, setSummary } = useTrip();
  const completed = trip.status === 'completed';
  const [est, setEst] = useState<{ estimate: Estimate | null; comparison: Comparison | null } | null>(null);
  const [recs, setRecs] = useState<{ cards: RecCard[]; categoryEstimates: Record<string, number>; note: string } | null>(null);
  const [planned, setPlanned] = useState<PlannedItem[]>([]);
  const [cat, setCat] = useState('all');
  const [error, setError] = useState<string | null>(null);
  const [refining, setRefining] = useState(false);

  const loadEstimate = useCallback(() => {
    api.get<{ estimate: Estimate | null; comparison: Comparison | null }>(`/trips/${trip.id}/estimate`).then(setEst).catch((e) => setError(errMsg(e)));
  }, [trip.id]);

  useEffect(() => {
    loadEstimate();
    api.get<any>(`/trips/${trip.id}/recommendations`).then(setRecs).catch((e) => setError(errMsg(e)));
    api.get<{ items: PlannedItem[] }>(`/trips/${trip.id}/planned-items`).then((r) => setPlanned(r.items)).catch(() => {});
  }, [trip.id, loadEstimate]);

  async function save(card: RecCard) {
    setError(null);
    try {
      const r = await api.post<{ item: PlannedItem }>(`/trips/${trip.id}/planned-items`, {
        category: card.category, title: card.title, provider: card.provider, externalUrl: card.url,
      });
      setPlanned((p) => [r.item, ...p]);
    } catch (e) { setError(errMsg(e)); }
  }

  async function remove(id: string) {
    try {
      await api.del(`/trips/${trip.id}/planned-items/${id}`);
      setPlanned((p) => p.filter((x) => x.id !== id));
    } catch (e) { setError(errMsg(e)); }
  }

  // Opening a link only notes that it was opened. It never creates a booking.
  function opened(card: RecCard) {
    const item = planned.find((p) => p.externalUrl === card.url);
    if (!item) return;
    api.post<{ item: PlannedItem }>(`/trips/${trip.id}/planned-items/${item.id}/click`)
      .then((r) => setPlanned((p) => p.map((x) => (x.id === item.id ? r.item : x))))
      .catch(() => {});
  }

  const cats = ORDER.filter((c) => recs?.cards.some((x) => x.category === c));
  const shown = cat === 'all' ? cats : [cat];

  return (
    <div className="space-y-6">
      <ErrorNote message={error} />

      <section className="card space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <h2 className="text-xl font-bold">Estimated trip cost</h2>
            <Estimated />
          </div>
          {!completed && (
            <button className="btn-soft btn-sm" onClick={() => setRefining((v) => !v)} aria-expanded={refining}>
              {refining ? 'Close' : 'Refine estimate'}
            </button>
          )}
        </div>

        {!est ? <Spinner /> : est.estimate && est.comparison ? (
          <>
            <div className="flex flex-wrap items-end gap-x-6 gap-y-1">
              <p className="text-3xl font-extrabold">{inr(est.estimate.total)}</p>
              <p className="pb-1 text-sm text-muted">against a budget of {inr(est.comparison.allocated)}</p>
            </div>
            {est.comparison.withinBudget ? (
              <p className="rounded-xl bg-mint-100 px-4 py-3 text-sm text-mint-700">
                This appears feasible based on the information we have. Actual costs can change.
              </p>
            ) : (
              <div className="space-y-1 rounded-xl bg-peach-100 px-4 py-3 text-sm text-peach-700">
                <p className="font-semibold">The estimate is {inr(est.comparison.difference)} above your budget.</p>
                {est.comparison.suggestions.length > 0 ? (
                  est.comparison.suggestions.map((s) => (
                    <p key={s.tier}>A {TIER_LABEL[s.tier].toLowerCase()} plan comes to about {inr(s.total)}, which fits.</p>
                  ))
                ) : (
                  <p>Nothing in our guide fits this budget. Try fewer days or a higher budget.</p>
                )}
              </div>
            )}
            <ul className="space-y-2">
              {Object.entries(est.estimate.byCategory).map(([k, v]) => (
                <li key={k} className="grid grid-cols-[8.5rem_1fr_auto] items-center gap-3 text-sm">
                  <span>{CATEGORY_LABEL[k] ?? k}</span>
                  <span className="h-2 overflow-hidden rounded-full bg-lagoon-100">
                    <span className="block h-full rounded-full bg-gradient-to-r from-lagoon-300 to-mint-400" style={{ width: `${(v / est.estimate!.total) * 100}%` }} />
                  </span>
                  <span className="font-semibold">{inr(v)}</span>
                </li>
              ))}
            </ul>
            <p className="text-xs text-muted">Based on: {est.estimate.basis}. These are planning estimates, not live prices or confirmed availability.</p>
            {est.estimate.assumptions.length > 0 && (
              <ul className="list-disc pl-5 text-xs text-muted">{est.estimate.assumptions.map((a) => <li key={a}>{a}</li>)}</ul>
            )}
          </>
        ) : <p className="text-sm text-muted">No estimate yet.</p>}

        {refining && (
          <RefineForm trip={trip} onSaved={(t, s) => { setTrip(t); setSummary(s); setRefining(false); loadEstimate(); }} />
        )}
      </section>

      <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
        <section className="space-y-5">
          <div className="flex flex-wrap gap-2" role="tablist" aria-label="Recommendation categories">
            {['all', ...cats].map((c) => (
              <button key={c} role="tab" aria-selected={cat === c} onClick={() => setCat(c)} className={`tab ${cat === c ? 'tab-active' : ''}`}>
                {c === 'all' ? 'Everything' : CATEGORY_LABEL[c]}
              </button>
            ))}
          </div>
          {!recs ? <Spinner /> : shown.map((c) => (
            <div key={c} className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-lg font-bold">{CATEGORY_LABEL[c]}</h3>
                {recs.categoryEstimates[c] != null && (
                  <span className="text-sm text-muted">about {inr(recs.categoryEstimates[c])} for your trip <Estimated /></span>
                )}
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                {recs.cards.filter((x) => x.category === c).map((card) => {
                  const isSaved = planned.some((p) => p.externalUrl === card.url);
                  return (
                    <article key={card.url} className="card flex flex-col !p-4">
                      <p className="text-xs font-semibold text-lagoon-700">{card.provider}</p>
                      <h4 className="mt-0.5 font-semibold">{card.title}</h4>
                      <p className="mt-1 flex-1 text-sm text-muted">{card.note}</p>
                      <div className="mt-3 flex flex-wrap gap-2">
                        <a href={card.url} target="_blank" rel="noopener noreferrer" className="btn-primary btn-sm" onClick={() => opened(card)}>
                          View / Book
                        </a>
                        {!completed && (
                          <button className="btn-soft btn-sm" disabled={isSaved} onClick={() => save(card)}>
                            {isSaved ? 'Saved' : 'Save to plan'}
                          </button>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          ))}
          {recs && <p className="text-xs text-muted">{recs.note}</p>}
        </section>

        <aside className="space-y-6">
          <section className="card">
            <h3 className="font-bold">Saved for this trip</h3>
            {planned.length === 0 ? (
              <p className="mt-2 text-sm text-muted">Save options you like. Saved options are not bookings and do not count as spending.</p>
            ) : (
              <ul className="mt-3 space-y-3">
                {planned.map((p) => (
                  <li key={p.id} className="text-sm">
                    <p className="font-semibold">{p.title}</p>
                    <p className="text-xs text-muted">{p.provider}{p.linkClickedAt ? ' · link opened' : ''}</p>
                    {!completed && <button className="mt-1 text-xs font-semibold text-rose-700 underline" onClick={() => remove(p.id)}>Remove</button>}
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-4 text-xs text-muted">Booked something? Report it on the Bookings tab with the real amount.</p>
          </section>
          <section className="card !p-3">
            <DestinationMap destination={trip.destination} />
          </section>
        </aside>
      </div>
    </div>
  );
}

function RefineForm({ trip, onSaved }: { trip: Trip; onSaved: (t: Trip, s: Summary) => void }) {
  const p = trip.preferences ?? {};
  const [start, setStart] = useState(p.startDate ? toInputDate(p.startDate) : '');
  const [end, setEnd] = useState(p.endDate ? toInputDate(p.endDate) : '');
  const [travellers, setTravellers] = useState(p.travellers ? String(p.travellers) : '');
  const [tier, setTier] = useState(p.accommodationTier ?? '');
  const [error, setError] = useState<string | null>(null);
  const [fields, setFields] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true); setError(null); setFields({});
    try {
      const r = await api.patch<{ trip: Trip; summary: Summary }>(`/trips/${trip.id}`, {
        preferences: { startDate: start, endDate: end, travellers, accommodationTier: tier },
      });
      onSaved(r.trip, r.summary);
    } catch (err) {
      setError(errMsg(err)); setFields(errFields(err)); setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4 rounded-xl bg-white/70 p-4" noValidate>
      <p className="text-sm text-muted">All optional. They only make the estimate more accurate.</p>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Start date" htmlFor="rs"><input id="rs" type="date" className="input" value={start} onChange={(e) => setStart(e.target.value)} /></Field>
        <Field label="End date" htmlFor="re" error={fields['preferences.endDate']}><input id="re" type="date" className="input" value={end} onChange={(e) => setEnd(e.target.value)} /></Field>
        <Field label="Travellers" htmlFor="rt" error={fields['preferences.travellers']}>
          <input id="rt" type="number" min={1} max={50} className="input" value={travellers} onChange={(e) => setTravellers(e.target.value)} />
        </Field>
        <Field label="Stay type" htmlFor="rk">
          <select id="rk" className="input" value={tier} onChange={(e) => setTier(e.target.value as typeof tier)}>
            <option value="">Not decided</option>
            <option value="budget">Budget</option>
            <option value="mid">Mid-range</option>
            <option value="premium">Premium</option>
          </select>
        </Field>
      </div>
      <ErrorNote message={error} />
      <button className="btn-primary" disabled={busy}>{busy ? 'Saving' : 'Update estimate'}</button>
    </form>
  );
}
