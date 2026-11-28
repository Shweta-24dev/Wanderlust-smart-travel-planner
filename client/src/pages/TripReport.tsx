import { useEffect, useState } from 'react';
import { api, errMsg } from '../api';
import { ErrorNote, Spinner, Stat } from '../components/ui';
import { BOOKING_TYPE_LABEL, CATEGORY_LABEL, EXPENSE_CATEGORIES, SOURCE_LABEL, fmtDate, inr } from '../lib/format';
import { useTrip } from '../lib/tripContext';
import type { Booking, BudgetTx, Expense, Summary } from '../types';

interface Report {
  summary: Summary; budgetTransactions: BudgetTx[]; expenses: Expense[]; bookings: Booking[]; notes: string[]; generatedAt: string;
}

export default function TripReport() {
  const { trip, summary: live } = useTrip();
  const [report, setReport] = useState<Report | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Reload whenever totals change (for example after reopening and correcting something).
  useEffect(() => {
    api.get<Report>(`/trips/${trip.id}/report`).then(setReport).catch((e) => setError(errMsg(e)));
  }, [trip.id, trip.status, live.actual, live.allocated]);

  if (error) return <ErrorNote message={error} />;
  if (!report) return <Spinner label="Building your report" />;
  const s = report.summary;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold">Trip financial report</h2>
          <p className="text-sm text-muted">
            {trip.status === 'completed' ? `Completed ${fmtDate(trip.completedAt)}` : 'This trip is not completed yet, so figures can still change.'}
            {trip.reopenCount > 0 ? ` · Reopened ${trip.reopenCount} time${trip.reopenCount === 1 ? '' : 's'}` : ''}
          </p>
        </div>
        <button className="btn-soft no-print" onClick={() => window.print()}>Print or save as PDF</button>
      </div>

      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Starting budget" value={inr(s.initial)} />
        <Stat label="Budget added" value={inr(s.increases + s.adjustments)} />
        <Stat label="Total budget" value={inr(s.allocated)} />
        <Stat label="Actual spending" value={inr(s.actual)} sub={s.refunded ? `after ${inr(s.refunded)} refunded` : undefined} />
        <Stat label="Remaining" value={inr(s.remaining)} sub={s.overBudget ? 'Over budget' : undefined} />
        <Stat label="Booked, not yet paid" value={inr(s.unpaidCommitments)} />
      </section>

      <section className="card">
        <h3 className="font-bold">By category</h3>
        <ul className="mt-3 divide-y divide-lagoon-100 text-sm">
          {EXPENSE_CATEGORIES.filter((c) => s.byCategory[c] !== 0).map((c) => (
            <li key={c} className="flex justify-between py-2"><span>{CATEGORY_LABEL[c]}</span><span className="font-semibold">{inr(s.byCategory[c])}</span></li>
          ))}
          {EXPENSE_CATEGORIES.every((c) => s.byCategory[c] === 0) && <li className="py-2 text-muted">No spending recorded.</li>}
        </ul>
      </section>

      <section className="card">
        <h3 className="font-bold">Budget history</h3>
        <ul className="mt-3 divide-y divide-lagoon-100 text-sm">
          {report.budgetTransactions.map((t) => (
            <li key={t.id} className="flex justify-between py-2">
              <span>{t.type === 'initial' ? 'Starting budget' : t.type === 'increase' ? 'Budget increase' : 'Adjustment'} · {fmtDate(t.createdAt)}{t.reason ? ` · ${t.reason}` : ''}</span>
              <span className="font-semibold">{inr(t.amount)}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="card">
        <h3 className="font-bold">Expense history</h3>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[34rem] text-left text-sm">
            <thead className="text-xs text-muted">
              <tr><th className="py-2 pr-3 font-medium">Date</th><th className="pr-3 font-medium">Item</th><th className="pr-3 font-medium">Category</th><th className="pr-3 font-medium">Source</th><th className="text-right font-medium">Amount</th></tr>
            </thead>
            <tbody className="divide-y divide-lagoon-100">
              {report.expenses.map((x) => (
                <tr key={x.id} className={x.status === 'void' ? 'text-muted line-through' : ''}>
                  <td className="py-2 pr-3">{fmtDate(x.date)}</td>
                  <td className="pr-3">{x.title}{x.status === 'void' ? ' (removed)' : ''}</td>
                  <td className="pr-3">{CATEGORY_LABEL[x.category]}</td>
                  <td className="pr-3">{SOURCE_LABEL[x.source]}</td>
                  <td className="text-right font-semibold">{x.kind === 'refund' ? '−' : ''}{inr(x.amount)}</td>
                </tr>
              ))}
              {report.expenses.length === 0 && <tr><td colSpan={5} className="py-3 text-muted">No expenses recorded.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>

      <section className="card">
        <h3 className="font-bold">Bookings</h3>
        <ul className="mt-3 divide-y divide-lagoon-100 text-sm">
          {report.bookings.map((b) => (
            <li key={b.id} className="flex flex-wrap justify-between gap-2 py-2">
              <span>{b.title} · {b.provider} · {BOOKING_TYPE_LABEL[b.type]}{b.status === 'cancelled' ? ' · cancelled' : ''}</span>
              <span className="font-semibold">{b.amount != null ? inr(b.amount) : 'Price not entered'}</span>
            </li>
          ))}
          {report.bookings.length === 0 && <li className="py-2 text-muted">No bookings reported.</li>}
        </ul>
      </section>

      <div className="space-y-1 text-xs text-muted">
        {report.notes.map((n) => <p key={n}>{n}</p>)}
      </div>
    </div>
  );
}
