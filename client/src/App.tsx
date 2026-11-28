import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import type { ReactNode } from 'react';
import Layout from './components/Layout';
import { Spinner } from './components/ui';
import { useAuth } from './context/AuthContext';
import Explore from './pages/Explore';
import { Login, Register } from './pages/Auth';
import MyTrips from './pages/MyTrips';
import MyBudget from './pages/MyBudget';
import MyBookings from './pages/MyBookings';
import Profile from './pages/Profile';
import TripLayout from './pages/TripLayout';
import TripPlan from './pages/TripPlan';
import TripBudget from './pages/TripBudget';
import TripBookings from './pages/TripBookings';
import TripReport from './pages/TripReport';

function Protected({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <Spinner />;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return <>{children}</>;
}

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Explore />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/trips" element={<Protected><MyTrips /></Protected>} />
        <Route path="/trips/:tripId" element={<Protected><TripLayout /></Protected>}>
          <Route index element={<TripPlan />} />
          <Route path="budget" element={<TripBudget />} />
          <Route path="bookings" element={<TripBookings />} />
          <Route path="report" element={<TripReport />} />
        </Route>
        <Route path="/budget" element={<Protected><MyBudget /></Protected>} />
        <Route path="/bookings" element={<Protected><MyBookings /></Protected>} />
        <Route path="/profile" element={<Protected><Profile /></Protected>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
