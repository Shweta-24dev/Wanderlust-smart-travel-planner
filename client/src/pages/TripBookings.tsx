import { useCallback, useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { api, errFields, errMsg } from '../api';
import { ErrorNote, Field, Spinner } from '../components/ui';
import { BOOKING_TYPE_LABEL, fmtDate, inr, toInputDate, toRupeesString } from '../lib/format';
import { useTrip } from '../lib/tripContext';
import type { Booking, BookingType, Summary } from '../types';

export default function TripBookings() {
  const { trip, setSummary } = useTrip();
  const completed = trip.status === 'completed';
  const [bookings, setBookings] = useState<Booking[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);

  const load = useCallback(() => {
    api.get<{ bookings: Booking[] }>(`/trips/${trip.id}/bookings`).then((r) => setBookings(r.bookings)).catch((e) => setError(errMsg(e)));
  }, [trip.id]);
  useEffect(load, [load]);

  const changed = (s: Summary) => { setSummary(s); load(); };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold">Bookings for this trip</h2>
          <p className="mt-1 max-w-xl text-sm text-muted">
            Booked on a provider site? Report it here with the real amount. A link click is not a booking, so nothing appears until you add it.
          </p>
        </div>
        {!completed && <button className="btn-primary" onClick={() => setAdding((v) => !v)}>{adding ? 'Close' : 'Report a booking'}</button>}
      </div>

      <ErrorNote message={error} />
      {adding && <div className="card"><BookingForm tripId={trip.id} onDone={(s) => { changed(s); setAdding(false); }} onCancel={() => setAdding(false)} /></div>}

      {!bookings ? <Spinner /> : bookings.length === 0 ? (
        <div className="card text-center text-sm text-muted">No bookings reported yet.</div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {bookings.map((b) => <BookingCard key={b.id} booking={b} tripId={trip.id} locked={completed} onChange={changed} />)}
        </div>
      )}
    </div>
  );
}

function BookingForm({ tripId, onDone, onCancel }: { tripId: string; onDone: (s: Summary) => void; onCancel: () => void }) {
  const [type, setType] = useState<BookingType | ''>('');
  const [provider, setProvider] = useState('');
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [travelDate, setTravelDate] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [fields, setFields] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true); setError(null); setFields({});
    try {
      const r = await api.post<{ summary: Summary }>(`/trips/${tripId}/bookings`, { type, provider, title, amount: amount.replace(/,/g, ''), travelDate });
      onDone(r.summary);
    } catch (err) { setError(errMsg(err)); setFields(errFields(err)); setBusy(false); }
  }

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Type" htmlFor="bty" error={fields.type}>
          <select id="bty" className="input" value={type} onChange={(e) => setType(e.target.value as BookingType)}>
            <option value="">Choose a type</option>
            {Object.entries(BOOKING_TYPE_LABEL).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
          </select>
        </Field>
        <Field label="Provider" htmlFor="bpr" error={fields.provider}><input id="bpr" className="input" value={provider} onChange={(e) => setProvider(e.target.value)} placeholder="redBus, Booking.com" /></Field>
        <Field label="What did you book?" htmlFor="bti" error={fields.title}><input id="bti" className="input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Delhi to Leh flight" /></Field>
        <Field label="Total price (₹, optional)" htmlFor="bam" error={fields.amount} hint="Leave empty if you do not know it yet.">
          <input id="bam" className="input" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} />
        </Field>
        <Field label="Travel date (optional)" htmlFor="bdt" error={fields.travelDate}><input id="bdt" type="date" className="input" value={travelDate} onChange={(e) => setTravelDate(e.target.value)} /></Field>
      </div>
      <ErrorNote message={error} />
      <div className="flex gap-2">
        <button className="btn-primary" disabled={busy}>{busy ? 'Saving' : 'Save booking'}</button>
        <button type="button" className="btn-ghost" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
}

function BookingCard({ booking: b, tripId, locked, onChange }: {
  booking: Booking; tripId: string; locked: boolean; onChange: (s: Summary) => void;
}) {
  const [mode, setMode] = useState<'view' | 'pay' | 'edit' | 'cancel'>('view');
  const [error, setError] = useState<string | null>(null);
  const [fields, setFields] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const paid = b.payment?.amount ?? 0;
  const unpaid = b.status === 'confirmed' && b.amount != null ? Math.max(0, b.amount - paid) : 0;
  const cancelled = b.status === 'cancelled';

  const [payAmount, setPayAmount] = useState(b.amount != null ? toRupeesString(Math.max(b.amount - paid, 0)) : '');
  const [payDate, setPayDate] = useState(toInputDate());
  const [newAmount, setNewAmount] = useState(b.amount != null ? toRupeesString(b.amount) : '');
  const [outcome, setOutcome] = useState<'refunded' | 'non_refundable' | ''>('');
  const [refundAmount, setRefundAmount] = useState(toRupeesString(paid));

  async function act(fn: () => Promise<{ summary: Summary }>) {
    setBusy(true); setError(null); setFields({});
    try { onChange((await fn()).summary); setMode('view'); }
    catch (e) { setError(errMsg(e)); setFields(errFields(e)); }
    finally { setBusy(false); }
  }
  const clean = (s: string) => s.replace(/,/g, '');
  const base = `/trips/${tripId}/bookings/${b.id}`;

  return (
    <article className={`card space-y-3 ${cancelled ? 'opacity-80' : ''}`}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="font-bold">{b.title}</h3>
          <p className="text-sm text-muted">{b.provider} · {BOOKING_TYPE_LABEL[b.type]}{b.travelDate ? ` · ${fmtDate(b.travelDate)}` : ''}</p>
        </div>
        <span className={`chip ${cancelled ? 'bg-rose-100 text-rose-700' : 'bg-mint-100 text-mint-700'}`}>
          {cancelled ? 'Cancelled' : 'Confirmed by you'}
        </span>
      </div>

      <dl className="grid grid-cols-3 gap-2 text-sm">
        <div><dt className="text-xs text-muted">Price</dt><dd className="font-semibold">{b.amount != null ? inr(b.amount) : 'Not entered'}</dd></div>
        <div><dt className="text-xs text-muted">Paid</dt><dd className="font-semibold">{inr(paid)}</dd></div>
        <div><dt className="text-xs text-muted">Still to pay</dt><dd className="font-semibold">{b.amount != null ? inr(unpaid) : 'Unknown'}</dd></div>
      </dl>
      {cancelled && b.cancellation && (
        <p className="text-xs text-muted">
          {b.cancellation.outcome === 'refunded' ? 'The payment was refunded and recorded as a refund.'
            : b.cancellation.outcome === 'non_refundable' ? 'The payment was not refundable, so it stays in your spending.'
            : 'Nothing had been paid.'}
        </p>
      )}

      {mode === 'pay' && (
        <form className="space-y-3 rounded-xl bg-white/70 p-3" onSubmit={(e) => { e.preventDefault(); act(() => api.post(`${base}/payment`, { amount: clean(payAmount), paidAt: payDate })); }}>
          <p className="text-xs text-muted">This adds one expense to your budget. You can record one payment per booking.</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Amount paid (₹)" htmlFor={`pa${b.id}`} error={fields.amount}><input id={`pa${b.id}`} className="input" inputMode="decimal" value={payAmount} onChange={(e) => setPayAmount(e.target.value)} /></Field>
            <Field label="Paid on" htmlFor={`pd${b.id}`}><input id={`pd${b.id}`} type="date" className="input" value={payDate} onChange={(e) => setPayDate(e.target.value)} /></Field>
          </div>
          <div className="flex gap-2"><button className="btn-primary btn-sm" disabled={busy}>Record payment</button><button type="button" className="btn-ghost btn-sm" onClick={() => setMode('view')}>Cancel</button></div>
        </form>
      )}

      {mode === 'edit' && (
        <form className="space-y-3 rounded-xl bg-white/70 p-3" onSubmit={(e) => { e.preventDefault(); act(() => api.patch(base, { amount: clean(newAmount) })); }}>
          <Field label="Total price (₹)" htmlFor={`na${b.id}`} error={fields.amount}><input id={`na${b.id}`} className="input" inputMode="decimal" value={newAmount} onChange={(e) => setNewAmount(e.target.value)} /></Field>
          <div className="flex gap-2"><button className="btn-primary btn-sm" disabled={busy}>Save price</button><button type="button" className="btn-ghost btn-sm" onClick={() => setMode('view')}>Cancel</button></div>
        </form>
      )}

      {mode === 'cancel' && (
        <form className="space-y-3 rounded-xl bg-rose-100/50 p-3"
          onSubmit={(e) => { e.preventDefault(); act(() => api.post(`${base}/cancel`, paid > 0 ? { outcome, refundAmount: outcome === 'refunded' ? clean(refundAmount) : undefined } : {})); }}>
          {paid > 0 ? (
            <>
              <p className="text-sm">You paid {inr(paid)}. Did you get it back?</p>
              <label className="flex items-center gap-2 text-sm"><input type="radio" name={`o${b.id}`} checked={outcome === 'refunded'} onChange={() => setOutcome('refunded')} /> Yes, it was refunded</label>
              <label className="flex items-center gap-2 text-sm"><input type="radio" name={`o${b.id}`} checked={outcome === 'non_refundable'} onChange={() => setOutcome('non_refundable')} /> No, it was not refundable</label>
              {outcome === 'refunded' && (
                <Field label="Refunded amount (₹)" htmlFor={`ra${b.id}`} error={fields.refundAmount}><input id={`ra${b.id}`} className="input" inputMode="decimal" value={refundAmount} onChange={(e) => setRefundAmount(e.target.value)} /></Field>
              )}
              {fields.outcome && <p className="text-xs font-medium text-rose-700">{fields.outcome}</p>}
              <p className="text-xs text-muted">Your spending is never erased. A refund is recorded separately and reduces net spending.</p>
            </>
          ) : <p className="text-sm">Nothing has been paid, so cancelling just removes the unpaid amount from your plan.</p>}
          <div className="flex gap-2"><button className="btn-danger btn-sm" disabled={busy}>Cancel this booking</button><button type="button" className="btn-ghost btn-sm" onClick={() => setMode('view')}>Keep it</button></div>
        </form>
      )}

      <ErrorNote message={error} />

      {!locked && !cancelled && mode === 'view' && (
        <div className="flex flex-wrap gap-2">
          {!b.payment ? <button className="btn-primary btn-sm" onClick={() => setMode('pay')}>Record payment</button>
            : <button className="btn-soft btn-sm" disabled={busy} onClick={() => { if (confirm('Remove this payment? Its expense will be taken out of your totals.')) act(() => api.del(`${base}/payment`)); }}>Remove payment</button>}
          <button className="btn-soft btn-sm" onClick={() => setMode('edit')}>Edit price</button>
          <button className="btn-danger btn-sm" onClick={() => setMode('cancel')}>Cancel booking</button>
        </div>
      )}
    </article>
  );
}
