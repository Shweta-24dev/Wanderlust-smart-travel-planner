import { Link, NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const LINKS = [
  { to: '/', label: 'Explore', end: true },
  { to: '/trips', label: 'My Trips', end: false },
  { to: '/budget', label: 'My Budget', end: false },
  { to: '/bookings', label: 'My Bookings', end: false },
  { to: '/profile', label: 'Profile', end: false },
];

function Logo() {
  return (
    <Link to="/" className="flex items-center gap-2.5 font-extrabold tracking-tight text-lagoon-700">
      <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-lagoon-300 via-lagoon-500 to-mint-400 text-white shadow-glow" aria-hidden="true">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="9" /><path d="M15.5 8.5 13.5 13.5 8.5 15.5 10.5 10.5z" />
        </svg>
      </span>
      <span className="text-lg">Wanderlust</span>
    </Link>
  );
}

export default function Layout() {
  const { user } = useAuth();
  return (
    <div className="min-h-screen pb-24 md:pb-10">
      <header className="sticky top-0 z-30 border-b border-white/70 bg-white/60 backdrop-blur-lg">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4">
          <Logo />
          {user ? (
            <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
              {LINKS.map((l) => (
                <NavLink key={l.to} to={l.to} end={l.end} className={({ isActive }) => `tab ${isActive ? 'tab-active' : ''}`}>
                  {l.label}
                </NavLink>
              ))}
            </nav>
          ) : (
            <div className="flex items-center gap-2">
              <Link to="/login" className="btn-ghost">Sign in</Link>
              <Link to="/register" className="btn-primary">Create account</Link>
            </div>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pt-8">
        <Outlet />
      </main>

      {user && (
        <nav aria-label="Main" className="fixed inset-x-3 bottom-3 z-30 grid grid-cols-5 gap-1 rounded-2xl border border-white/80 bg-white/80 p-1.5 shadow-soft backdrop-blur-lg md:hidden">
          {LINKS.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              end={l.end}
              className={({ isActive }) =>
                `rounded-xl px-1 py-2 text-center text-[11px] font-semibold leading-tight ${isActive ? 'bg-lagoon-100 text-lagoon-700' : 'text-muted'}`
              }
            >
              {l.label.replace('My ', '')}
            </NavLink>
          ))}
        </nav>
      )}
    </div>
  );
}
