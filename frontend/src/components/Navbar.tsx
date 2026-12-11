import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Calendar, LogOut, ShieldCheck, Ticket } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function Navbar() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/auth');
  };

  const linkClass = (path: string) =>
    `px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
      location.pathname === path
        ? 'bg-indigo-600 text-white'
        : 'text-slate-300 hover:bg-slate-800 hover:text-white'
    }`;

  return (
    <header className="sticky top-0 z-30 border-b border-slate-800 bg-slate-950/90 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
        <Link to="/" className="flex items-center gap-2.5 text-lg font-bold tracking-tight text-white">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-lg shadow-indigo-500/30">
            <Ticket className="h-5 w-5" />
          </span>
          <span>EventCraft</span>
        </Link>

        {user && (
          <nav className="flex items-center gap-2 sm:gap-3">
            <Link to="/" className={linkClass('/')}>
              <span className="flex items-center gap-1.5">
                <Calendar className="h-4 w-4" />
                <span className="hidden sm:inline">Events</span>
              </span>
            </Link>
            <Link to="/bookings" className={linkClass('/bookings')}>
              <span className="flex items-center gap-1.5">
                <Ticket className="h-4 w-4" />
                <span className="hidden sm:inline">My Bookings</span>
              </span>
            </Link>
            {user.role === 'ADMIN' && (
              <Link to="/admin" className={linkClass('/admin')}>
                <span className="flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4" />
                  <span className="hidden sm:inline">Admin</span>
                </span>
              </Link>
            )}

            <div className="ml-2 flex items-center gap-3 border-l border-slate-800 pl-3">
              <div className="hidden text-right md:block">
                <p className="text-xs font-semibold text-white">{user.name}</p>
                <p className="text-[11px] uppercase tracking-wider text-indigo-400">{user.role}</p>
              </div>
              <button
                onClick={handleLogout}
                title="Sign out"
                className="flex items-center gap-1.5 rounded-lg border border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:border-rose-500/60 hover:bg-rose-500/10 hover:text-rose-300"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Logout</span>
              </button>
            </div>
          </nav>
        )}
      </div>
    </header>
  );
}
