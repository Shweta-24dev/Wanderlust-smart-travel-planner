import { useCallback, useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { api, errFields, errMsg } from '../api';
import { ErrorNote, Field, Spinner, Stat } from '../components/ui';
import { CATEGORY_LABEL, EXPENSE_CATEGORIES, SOURCE_LABEL, fmtDate, inr, toInputDate, toRupeesString } from '../lib/format';
import { useTrip } from '../lib/tripContext';
import type { BudgetTx, Category, Expense, Summary } from '../types';

interface ExpenseValues { title: string; category: Category | ''; amount: string; date: string; note: string }

export default function TripBudget() {
  const { trip, summary, setSummary } = useTrip();
  const completed = trip.status === 'completed';
  const [txs, setTxs] = useState<BudgetTx[]>([]);
  const [expenses, setExpenses] = useState<Expense[] | null>(null);
  const [filter, setFilter] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);

  const loadTxs = useCallback(() => {
    api.get<{ transactions: BudgetTx[] }>(`/trips/${trip.id}/budget/transactions`).then((r) => setTxs(r.transactions)).catch(() => {});
  }, [trip.id]);
  const loadExpenses = useCallback(() => {
    api.get<{ items: Expense[] }>(`/trips/${trip.id}/expenses${filter ? `?category=${filter}` : ''}`)
      .then((r) => setExpenses(r.items)).catch((e) => setError(errMsg(e)));
  }, [trip.id, filter]);

  useEffect(loadTxs, [loadTxs]);
  useEffect(loadExpenses, [loadExpenses]);

  const changed = (s: Summary) => { setSummary(s); loadExpenses(); };

  async function addExpense(v: ExpenseValues) {
    const r = await api.post<{ summary: Summary }>(`/trips/${trip.id}/expenses`, v);
    changed(r.summary);
    setAdding(false);
  }

  const cats = EXPENSE_CATEGORIES.filter((c) => summary.byCategory[c] !== 0);

  return (
    <div className="space-y-6">
      <ErrorNote message={error} />

      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Total budget" value={inr(summary.allocated)} sub={`${inr(summary.initial)} to start${summary.increases ? `, +${inr(summary.increases)} added` : ''}`} />
        <Stat label="Spent" value={inr(summary.actual)} sub={summary.refunded ? `${inr(summary.spent)} minus ${inr(summary.refunded)} refunded` : undefined} />
        <Stat label="Left" value={inr(summary.remaining)} />
        <Stat label="Booked, not yet paid" value={inr(summary.unpaidCommitments)}
          sub={summary.unpaidCommitments > 0 ? `${inr(summary.projectedRemaining)} left once paid` : summary.unknownAmountBookings ? `${summary.unknownAmountBookings} booking(s) without an amount` : undefined} />
      </section>

      {cats.length > 0 && (
        <section className="card">
          <h2 className="font-bold">Where the money went</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {cats.map((c) => (
              <span key={c} className="chip bg-lagoon-100 text-lagoon-700">{CATEGORY_LABEL[c]}: {inr(summary.byCategory[c])}</span>
            ))}
          </div>
        </section>
      )}

      <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-bold">Expenses</h2>
            <div className="flex flex-wrap items-center gap-2">
              <label className="sr-only" htmlFor="cf">Filter by category</label>
              <select id="cf" className="input !w-auto !py-2" value={filter} onChange={(e) => setFilter(e.target.value)}>
                <option value="">All categories</option>
                {EXPENSE_CATEGORIES.map((c) => <option key={c} value={c}>{CATEGORY_LABEL[c]}</option>)}
              </select>
              {!completed && <button className="btn-primary" onClick={() => setAdding((v) => !v)}>{adding ? 'Close' : 'Add expense'}</button>}
            </div>
          </div>

          {adding && (
            <div className="card">
              <ExpenseForm submitLabel="Save expense" onSubmit={addExpense} onCancel={() => setAdding(false)} />
            </div>
          )}

          {!expenses ? <Spinner /> : expenses.length === 0 ? (
            <div className="card text-center text-sm text-muted">
              {filter ? 'No expenses in this category.' : 'No expenses yet. Add what you spend and the budget updates right away.'}
            </div>
          ) : (
            <ul className="space-y-3">
              {expenses.map((x) => (
                <ExpenseItem key={x.id} expense={x} tripId={trip.id} locked={completed} onChange={changed} />
              ))}
            </ul>
          )}
        </section>

        <aside className="space-y-6">
          {!completed && <BudgetChange tripId={trip.id} onDone={(s) => { setSummary(s); loadTxs(); }} />}
          <section className="card">
            <h3 className="font-bold">Budget history</h3>
            <ul className="mt-3 space-y-2 text-sm">
              {txs.map((t) => (
                <li key={t.id} className="flex items-start justify-between gap-3">
                  <span>
                    <span className="font-semibold">{t.type === 'initial' ? 'Starting budget' : t.type === 'increase' ? 'Budget increase' : 'Adjustment'}</span>
                    <span className="block text-xs text-muted">{fmtDate(t.createdAt)}{t.reason ? ` · ${t.reason}` : ''}</span>
                  </span>
                  <span className="font-semibold">{t.amount < 0 ? '−' : t.type === 'initial' ? '' : '+'}{inr(Math.abs(t.amount))}</span>
                </li>
              ))}
            </ul>
          </section>
        </aside>
      </div>
    </div>
  );
}

function BudgetChange({ tripId, onDone }: { tripId: string; onDone: (s: Summary) => void }) {
  const [type, setType] = useState<'increase' | 'adjustment'>('increase');
  const [amount, setAmount] = useState('');
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [fields, setFields] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true); setError(null); setFields({});
    try {
      const r = await api.post<{ summary: Summary }>(`/trips/${tripId}/budget/transactions`, { type, amount: amount.replace(/,/g, ''), reason });
      onDone(r.summary);
      setAmount(''); setReason('');
    } catch (err) {
      setError(errMsg(err)); setFields(errFields(err));
    } finally { setBusy(false); }
  }

  return (
    <form onSubmit={submit} className="card space-y-4" noValidate>
      <h3 className="font-bold">Change your budget</h3>
      <Field label="Type" htmlFor="bt">
        <select id="bt" className="input" value={type} onChange={(e) => setType(e.target.value as 'increase' | 'adjustment')}>
          <option value="increase">Add more budget</option>
          <option value="adjustment">Correct the total (can be negative)</option>
        </select>
      </Field>
      <Field label="Amount (₹)" htmlFor="ba" error={fields.amount}>
        <input id="ba" className="input" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="5,000" />
      </Field>
      <Field label="Reason (optional)" htmlFor="br">
        <input id="br" className="input" value={reason} onChange={(e) => setReason(e.target.value)} />
      </Field>
      <ErrorNote message={error} />
      <button className="btn-soft w-full" disabled={busy}>{busy ? 'Saving' : 'Save budget change'}</button>
      <p className="text-xs text-muted">Budget changes are kept separate from expenses, so your history stays clear.</p>
    </form>
  );
}

function ExpenseForm({ initial, submitLabel, onSubmit, onCancel }: {
  initial?: Expense; submitLabel: string; onSubmit: (v: ExpenseValues) => Promise<void>; onCancel?: () => void;
}) {
  const [v, setV] = useState<ExpenseValues>({
    title: initial?.title ?? '',
    category: initial?.category ?? '',
    amount: initial ? toRupeesString(initial.amount) : '',
    date: toInputDate(initial?.date),
    note: initial?.note ?? '',
  });
  const [error, setError] = useState<string | null>(null);
  const [fields, setFields] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const set = (k: keyof ExpenseValues) => (e: { target: { value: string } }) => setV((p) => ({ ...p, [k]: e.target.value }) as ExpenseValues);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true); setError(null); setFields({});
    try { await onSubmit({ ...v, amount: v.amount.replace(/,/g, '') }); }
    catch (err) { setError(errMsg(err)); setFields(errFields(err)); setBusy(false); }
  }

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="What was it for?" htmlFor="et" error={fields.title}><input id="et" className="input" value={v.title} onChange={set('title')} placeholder="Taxi to the lake" /></Field>
        <Field label="Category" htmlFor="ec" error={fields.category}>
          <select id="ec" className="input" value={v.category} onChange={set('category')}>
            <option value="">Choose a category</option>
            {EXPENSE_CATEGORIES.map((c) => <option key={c} value={c}>{CATEGORY_LABEL[c]}</option>)}
          </select>
        </Field>
        <Field label="Amount (₹)" htmlFor="ea" error={fields.amount}><input id="ea" className="input" inputMode="decimal" value={v.amount} onChange={set('amount')} placeholder="1,200" /></Field>
        <Field label="Date" htmlFor="ed" error={fields.date}><input id="ed" type="date" className="input" value={v.date} onChange={set('date')} /></Field>
      </div>
      <Field label="Note (optional)" htmlFor="en" error={fields.note}><input id="en" className="input" value={v.note} onChange={set('note')} /></Field>
      <ErrorNote message={error} />
      <div className="flex gap-2">
        <button className="btn-primary" disabled={busy}>{busy ? 'Saving' : submitLabel}</button>
        {onCancel && <button type="button" className="btn-ghost" onClick={onCancel}>Cancel</button>}
      </div>
    </form>
  );
}

function ExpenseItem({ expense: x, tripId, locked, onChange }: {
  expense: Expense; tripId: string; locked: boolean; onChange: (s: Summary) => void;
}) {
  const [mode, setMode] = useState<'view' | 'edit' | 'refund'>('view');
  const [error, setError] = useState<string | null>(null);
  const [refundAmount, setRefundAmount] = useState(toRupeesString(x.amount));
  const [busy, setBusy] = useState(false);
  const linked = !!x.booking;

  async function act(fn: () => Promise<{ summary: Summary }>) {
    setBusy(true); setError(null);
    try { onChange((await fn()).summary); setMode('view'); } catch (e) { setError(errMsg(e)); } finally { setBusy(false); }
  }

  return (
    <li className="card !p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-semibold">{x.title}</p>
          <p className="text-xs text-muted">{CATEGORY_LABEL[x.category]} · {fmtDate(x.date)} · {SOURCE_LABEL[x.source]}</p>
          {x.note && <p className="mt-1 text-sm text-muted">{x.note}</p>}
        </div>
        <div className="text-right">
          <p className="font-bold">{inr(x.amount)}</p>
          {x.refund && <p className="text-xs font-semibold text-mint-700">Refunded {inr(x.refund.amount)}</p>}
        </div>
      </div>

      {mode === 'edit' && (
        <div className="mt-4 border-t border-lagoon-100 pt-4">
          <ExpenseForm initial={x} submitLabel="Save changes" onCancel={() => setMode('view')}
            onSubmit={async (v) => { onChange((await api.patch<{ summary: Summary }>(`/trips/${tripId}/expenses/${x.id}`, v)).summary); setMode('view'); }} />
        </div>
      )}

      {mode === 'refund' && (
        <form className="mt-4 flex flex-wrap items-end gap-3 border-t border-lagoon-100 pt-4"
          onSubmit={(e) => { e.preventDefault(); act(() => api.post(`/trips/${tripId}/expenses/${x.id}/refund`, { amount: refundAmount.replace(/,/g, '') })); }}>
          <Field label="Refund amount (₹)" htmlFor={`rf${x.id}`}>
            <input id={`rf${x.id}`} className="input" inputMode="decimal" value={refundAmount} onChange={(e) => setRefundAmount(e.target.value)} />
          </Field>
          <button className="btn-primary" disabled={busy}>Record refund</button>
          <button type="button" className="btn-ghost" onClick={() => setMode('view')}>Cancel</button>
        </form>
      )}

      <ErrorNote message={error} />

      {!locked && mode === 'view' && (
        <div className="mt-3 flex flex-wrap gap-2">
          {linked ? (
            <p className="text-xs text-muted">This is a booking payment. Manage it from the Bookings tab.</p>
          ) : (
            <>
              <button className="btn-soft btn-sm" onClick={() => setMode('edit')}>Edit</button>
              {!x.refund && <button className="btn-soft btn-sm" onClick={() => setMode('refund')}>Record refund</button>}
              <button className="btn-danger btn-sm" disabled={busy}
                onClick={() => { if (confirm('Remove this expense from your totals? It stays in the report as voided.')) act(() => api.post(`/trips/${tripId}/expenses/${x.id}/void`)); }}>
                Remove
              </button>
            </>
          )}
        </div>
      )}
    </li>
  );
}
