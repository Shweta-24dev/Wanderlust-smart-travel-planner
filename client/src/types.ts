export type Category = 'travel' | 'accommodation' | 'food' | 'local_transport' | 'activities' | 'shopping' | 'misc';
export type AlertLevel = 'green' | 'yellow' | 'orange' | 'red' | 'unknown';
export type TripStatus = 'planning' | 'active' | 'completed';

export interface User { id: string; name: string; email: string }

export interface Summary {
  initial: number; increases: number; adjustments: number; allocated: number;
  spent: number; refunded: number; actual: number; remaining: number;
  unpaidCommitments: number; projectedRemaining: number; unknownAmountBookings: number;
  percentUsed: number | null; alertLevel: AlertLevel; overBudget: boolean;
  byCategory: Record<Category, number>;
}

export interface Estimate {
  isEstimate: boolean; total: number; byCategory: Record<string, number>;
  tier: 'budget' | 'mid' | 'premium'; days: number; travellers: number;
  basis: string; assumptions: string[]; generatedAt: string;
}

export interface Preferences {
  startDate?: string; endDate?: string; travellers?: number;
  accommodationTier?: 'budget' | 'mid' | 'premium'; interests?: string[];
}

export interface Trip {
  id: string; destination: string; status: TripStatus; currency: string;
  preferences?: Preferences; estimate?: Estimate;
  alertThresholds: { yellow: number; orange: number; red: number };
  completedAt?: string; reopenCount: number; lastReopenedAt?: string; createdAt: string;
}
export interface TripWithSummary extends Trip { summary: Summary }

export interface Expense {
  id: string; kind: 'expense' | 'refund'; title: string; category: Category; amount: number;
  date: string; note?: string; source: 'manual' | 'booking_integration' | 'booking_reported';
  status: 'active' | 'void'; refundOf?: string; booking?: string; refund?: Expense | null;
}

export type BookingType = 'flight' | 'train' | 'bus' | 'stay' | 'activity' | 'transport' | 'other';
export interface Booking {
  id: string; trip: string; type: BookingType; provider: string; title: string;
  amount?: number; travelDate?: string; status: 'confirmed' | 'cancelled';
  confirmationSource: 'user_reported' | 'integration';
  payment?: { amount: number; paidAt: string; expense: string };
  cancellation?: { cancelledAt: string; outcome: 'no_payment' | 'refunded' | 'non_refundable'; refund?: string };
  tripInfo?: { id: string; destination?: string; status?: TripStatus };
}

export interface BudgetTx { id: string; type: 'initial' | 'increase' | 'adjustment'; amount: number; reason?: string; createdAt: string }
export interface PlannedItem { id: string; category: string; title: string; provider: string; externalUrl: string; linkClickedAt?: string }
export interface RecCard { category: string; provider: string; title: string; url: string; note: string }

export interface Comparison {
  estimateTotal: number; allocated: number; difference: number; withinBudget: boolean;
  suggestions: { tier: 'budget' | 'mid' | 'premium'; total: number }[];
}
