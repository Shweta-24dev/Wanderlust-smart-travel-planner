import type { AlertLevel, Category, Summary } from '../types';

export const inr = (paise: number) => {
  const rupees = paise / 100;
  const hasPaise = Math.abs(paise) % 100 !== 0;
  return `₹${rupees.toLocaleString('en-IN', { minimumFractionDigits: hasPaise ? 2 : 0, maximumFractionDigits: 2 })}`;
};

export const toRupeesString = (paise: number) => String(paise / 100);

export const fmtDate = (d?: string) =>
  d ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '';

export const toInputDate = (d?: string | Date) => {
  const date = d ? new Date(d) : new Date();
  return date.toISOString().slice(0, 10);
};

export const CATEGORY_LABEL: Record<string, string> = {
  travel: 'Travel', accommodation: 'Stays', food: 'Food', local_transport: 'Local transport',
  activities: 'Activities', places: 'Places', shopping: 'Shopping', misc: 'Other',
};
export const EXPENSE_CATEGORIES: Category[] = ['travel', 'accommodation', 'food', 'local_transport', 'activities', 'shopping', 'misc'];

export const SOURCE_LABEL: Record<string, string> = {
  manual: 'Added by you', booking_reported: 'From a booking you reported', booking_integration: 'From a connected provider',
};
export const BOOKING_TYPE_LABEL: Record<string, string> = {
  flight: 'Flight', train: 'Train', bus: 'Bus', stay: 'Stay', activity: 'Activity', transport: 'Local transport', other: 'Other',
};
export const STATUS_LABEL: Record<string, string> = { planning: 'Planning', active: 'Active', completed: 'Completed' };
export const STATUS_STYLE: Record<string, string> = {
  planning: 'bg-lilac-100 text-lagoon-700', active: 'bg-mint-100 text-mint-700', completed: 'bg-lagoon-100 text-lagoon-700',
};

export const ALERT: Record<AlertLevel, { label: string; bar: string; chip: string }> = {
  green: { label: 'On track', bar: 'from-mint-400 to-lagoon-300', chip: 'bg-mint-100 text-mint-700' },
  yellow: { label: 'Keep an eye on it', bar: 'from-sun-400 to-sun-200', chip: 'bg-sun-100 text-sun-700' },
  orange: { label: 'Getting close', bar: 'from-peach-400 to-peach-200', chip: 'bg-peach-100 text-peach-700' },
  red: { label: 'Almost out', bar: 'from-rose-400 to-rose-200', chip: 'bg-rose-100 text-rose-700' },
  unknown: { label: 'No budget set', bar: 'from-lagoon-200 to-lagoon-100', chip: 'bg-lagoon-100 text-lagoon-700' },
};

export function alertMessage(s: Summary): string {
  if (s.alertLevel === 'unknown') return 'Set a budget to start tracking.';
  if (s.overBudget) return `You are ${inr(-s.remaining)} over your budget.`;
  const pct = Math.round(s.percentUsed ?? 0);
  if (s.alertLevel === 'green') return `You have used ${pct}% of your budget.`;
  if (s.alertLevel === 'yellow') return `You have used ${pct}% of your budget. Keep an eye on it.`;
  if (s.alertLevel === 'orange') return `${pct}% of your budget is spent. Plan the rest carefully.`;
  return `${pct}% of your budget is spent. Only ${inr(s.remaining)} is left.`;
}

export const TIER_LABEL: Record<string, string> = { budget: 'Budget', mid: 'Mid-range', premium: 'Premium' };
