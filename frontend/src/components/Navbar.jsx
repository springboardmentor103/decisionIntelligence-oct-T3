import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import ThemeToggle from './ThemeToggle';
import NotificationBell from './NotificationBell';
import { clearAuthStorage, getStoredUser } from '../utils/storage';

const Navbar = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  // Read the signed-in user defensively: a malformed localStorage value must
  // never crash navigation.
  const storedUser = getStoredUser();
  const userName =
    (typeof storedUser.name === 'string' && storedUser.name.trim()) ||
    (typeof storedUser.email === 'string' && storedUser.email.trim()) ||
    'User';
  const userInitials =
    userName
      .trim()
      .split(' ')
      .filter(Boolean)
      .map((n) => n[0])
      .join('')
      .substring(0, 2)
      .toUpperCase() || 'U';

  const handleLogout = () => {
    clearAuthStorage();
    setMenuOpen(false);
    navigate('/login', { replace: true });
  };

  const isCurrent = (path) => location.pathname === path;

  return (
    <header className="sticky top-0 z-50 border-b border-gray-800/80 bg-[#0d0f12]/90 px-3 backdrop-blur-md sm:px-6">
      <div className="flex min-h-16 items-center justify-between gap-2">
        <div
          onClick={() => navigate('/dashboard')}
          className="group flex min-h-[44px] shrink-0 cursor-pointer items-center space-x-2.5"
        >
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-400 text-sm font-bold text-black shadow-md shadow-amber-400/20 transition-transform group-hover:scale-105">
            ✓
          </div>
          <span className="text-lg font-bold tracking-tight text-white transition-colors group-hover:text-amber-400">
            DecisionHub
          </span>
        </div>

        <nav className="hidden items-center space-x-2 text-sm font-medium lg:flex">
          <button
            type="button"
            onClick={() => navigate('/dashboard')}
            className={`flex items-center space-x-2 rounded-lg px-3 py-1.5 transition ${
              isCurrent('/dashboard')
                ? 'bg-gray-800 text-amber-400'
                : 'text-gray-400 hover:bg-gray-800/50 hover:text-white'
            }`}
          >
            <span>⊞</span>
            <span>Dashboard</span>
          </button>

          <button
            type="button"
            onClick={() => navigate('/communities')}
            className={`flex items-center space-x-2 rounded-lg px-3 py-1.5 transition ${
              isCurrent('/communities')
                ? 'bg-gray-800 text-amber-400'
                : 'text-gray-400 hover:bg-gray-800/50 hover:text-white'
            }`}
          >
            <span>👥</span>
            <span>Communities</span>
          </button>

          <button
            type="button"
            onClick={() => navigate('/analytics')}
            className={`flex items-center space-x-2 rounded-lg px-3 py-1.5 transition ${
              isCurrent('/analytics')
                ? 'bg-gray-800 text-amber-400'
                : 'text-gray-400 hover:bg-gray-800/50 hover:text-white'
            }`}
          >
            <span>📊</span>
            <span>Analytics</span>
          </button>

          <button
            type="button"
            onClick={() => navigate('/feedback')}
            className={`flex items-center space-x-2 rounded-lg px-3 py-1.5 transition ${
              isCurrent('/feedback')
                ? 'bg-gray-800 text-amber-400'
                : 'text-gray-400 hover:bg-gray-800/50 hover:text-white'
            }`}
          >
            <span>💬</span>
            <span>Feedback</span>
          </button>
        </nav>

        <div className="flex shrink-0 items-center gap-2">
          <div className="hidden items-center gap-2 lg:flex">
            {!isCurrent('/create-decision') && (
              <button
                type="button"
                onClick={() => navigate('/create-decision')}
                className="min-h-[44px] rounded-lg bg-amber-400 px-3 text-xs font-bold text-black transition hover:bg-amber-300"
              >
                + Create Decision
              </button>
            )}

            <div className="flex items-center gap-2.5 border-l border-gray-800 pl-3">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-amber-400 text-xs font-bold text-black shadow-sm">
                {userInitials}
              </div>
              <span className="hidden text-sm font-medium text-white lg:inline">
                {userName}
              </span>
              <button
                type="button"
                onClick={handleLogout}
                title="Sign out"
                aria-label="Sign out"
                className="min-h-[44px] min-w-[44px] rounded-lg p-2 text-gray-400 transition hover:bg-gray-800/60 hover:text-red-400"
              >
                ⇥
              </button>
            </div>
          </div>

          <NotificationBell />
          <ThemeToggle compact />

          <button
            type="button"
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((open) => !open)}
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-gray-700 text-gray-200 lg:hidden"
          >
            {menuOpen ? '✕' : '☰'}
          </button>
        </div>
      </div>

      {menuOpen && (
        <nav className="grid gap-2 border-t border-gray-800/80 py-3 lg:hidden">
          <button
            type="button"
            onClick={() => {
              navigate('/dashboard');
              setMenuOpen(false);
            }}
            className="min-h-[44px] rounded-lg px-3 text-left text-sm font-medium text-gray-300 hover:bg-gray-800/60"
          >
            Dashboard
          </button>

          <button
            type="button"
            onClick={() => {
              navigate('/communities');
              setMenuOpen(false);
            }}
            className="min-h-[44px] rounded-lg px-3 text-left text-sm font-medium text-gray-300 hover:bg-gray-800/60"
          >
            Communities
          </button>

          <button
            type="button"
            onClick={() => {
              navigate('/analytics');
              setMenuOpen(false);
            }}
            className="min-h-[44px] rounded-lg px-3 text-left text-sm font-medium text-gray-300 hover:bg-gray-800/60"
          >
            Analytics
          </button>

          <button
            type="button"
            onClick={() => {
              navigate('/feedback');
              setMenuOpen(false);
            }}
            className="min-h-[44px] rounded-lg px-3 text-left text-sm font-medium text-gray-300 hover:bg-gray-800/60"
          >
            Feedback
          </button>

          {!isCurrent('/create-decision') && (
            <button
              type="button"
              onClick={() => {
                navigate('/create-decision');
                setMenuOpen(false);
              }}
              className="min-h-[44px] rounded-lg bg-amber-400 px-3 text-left text-sm font-bold text-black hover:bg-amber-300"
            >
              + Create Decision
            </button>
          )}

          <div className="flex min-h-[44px] items-center justify-between border-t border-gray-800/80 px-3 pt-2">
            <span className="truncate text-sm text-gray-400">{userName}</span>
            <button
              type="button"
              onClick={handleLogout}
              className="min-h-[44px] min-w-[44px] rounded-lg text-sm text-gray-300 hover:text-red-400"
            >
              Sign out
            </button>
          </div>
        </nav>
      )}
    </header>
  );
};

export default Navbar;
