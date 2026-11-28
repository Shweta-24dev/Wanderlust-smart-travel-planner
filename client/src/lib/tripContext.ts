import { useOutletContext } from 'react-router-dom';
import type { Summary, Trip } from '../types';

export interface TripCtx {
  trip: Trip;
  summary: Summary;
  setTrip: (t: Trip) => void;
  setSummary: (s: Summary) => void;
  reload: () => Promise<void>;
}

export const useTrip = () => useOutletContext<TripCtx>();
