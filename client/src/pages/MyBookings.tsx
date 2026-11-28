import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, errMsg } from '../api';
import { Empty, ErrorNote, Spinner } from '../components/ui';
import { BOOKING_TYPE_LABEL, fmtDate, inr } from '../lib/format';
import type { Booking } from '../types';

export default function MyBookings() {
  const [bookings, setBookings] = useState<Booking[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api.get<{ bookings: Booking[] }>('/bookings')
      .then((r) => setBookings(r.bookings))
      .catch((e) => setError(errMsg(e)));
  }, []);

  if (error) return <ErrorNote message={error} />;
  if (!bookings) return <Spinner />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-extrabold">My bookings</h1>
        <p className="mt-1 text-muted">Every booking you have reported, across all trips.</p>
      </div>
      {bookings.length === 0 ? (
        <Empty title="No bookings reported yet">
          After you book on a provider site, open the trip's Bookings tab and report it with the real amount.
        </Empty>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {bookings.map((b) => {
            const paid = b.payment?.amount ?? 0;
            return (
              <Link key={b.id} to={`/trips/${b.tripInfo?.id ?? b.trip}/bookings`} className="card block transition hover:shadow-glow">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="font-bold">{b.title}</h2>
                    <p className="text-sm text-muted">{b.provider} · {BOOKING_TYPE_LABEL[b.type]} · {b.tripInfo?.destination}</p>
                  </div>
                  <span className={`chip ${b.status === 'cancelled' ? 'bg-rose-100 text-rose-700' : 'bg-mint-100 text-mint-700'}`}>
                    {b.status === 'cancelled' ? 'Cancelled' : 'Confirmed'}
                  </span>
                </div>
                <dl className="mt-3 grid grid-cols-3 gap-2 text-sm">
                  <div><dt className="text-xs text-muted">Amount</dt><dd className="font-semibold">{b.amount != null ? inr(b.amount) : 'Not entered'}</dd></div>
                  <div><dt className="text-xs text-muted">Paid</dt><dd className="font-semibold">{inr(paid)}</dd></div>
                  <div><dt className="text-xs text-muted">Travel date</dt><dd className="font-semibold">{b.travelDate ? fmtDate(b.travelDate) : 'Not set'}</dd></div>
                </dl>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
