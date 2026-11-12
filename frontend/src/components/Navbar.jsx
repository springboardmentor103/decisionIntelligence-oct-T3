import { useNavigate, useLocation } from 'react-router-dom';

const Navbar = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const storedUser = JSON.parse(localStorage.getItem('user') || '{}');
  const userName = storedUser.name || storedUser.email || 'User';
  const userInitials = userName
    .trim()
    .split(' ')
    .filter(Boolean)
    .map((n) => n[0])
    .join('')
    .substring(0, 2)
    .toUpperCase() || 'U';

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/login');
  };

  const isCurrent = (path) => location.pathname === path;

  return (
    <header className="h-16 border-b border-gray-800/80 px-6 flex items-center justify-between bg-[#0d0f12]/90 sticky top-0 z-50 backdrop-blur-md">
      {/* Brand Logo & Navigation */}
      <div className="flex items-center space-x-8">
        <div
          onClick={() => navigate('/dashboard')}
          className="flex items-center space-x-2.5 cursor-pointer group"
        >
          <div className="w-8 h-8 rounded-lg bg-amber-400 flex items-center justify-center font-bold text-black text-sm shadow-md shadow-amber-400/20 group-hover:scale-105 transition-transform">
            ✓
          </div>
          <span className="text-lg font-bold tracking-tight text-white group-hover:text-amber-400 transition-colors">
            DecisionHub
          </span>
        </div>

        <nav className="hidden md:flex items-center space-x-2 text-sm font-medium">
          <button
            onClick={() => navigate('/dashboard')}
            className={`px-3 py-1.5 rounded-lg flex items-center space-x-2 transition ${
              isCurrent('/dashboard')
                ? 'bg-gray-800 text-amber-400'
                : 'text-gray-400 hover:text-white hover:bg-gray-800/50'
            }`}
          >
            <span>⊞</span>
            <span>Dashboard</span>
          </button>

          <button
            onClick={() => navigate('/communities')}
            className={`px-3 py-1.5 rounded-lg flex items-center space-x-2 transition ${
              isCurrent('/communities')
                ? 'bg-gray-800 text-amber-400'
                : 'text-gray-400 hover:text-white hover:bg-gray-800/50'
            }`}
          >
            <span>👥</span>
            <span>Communities</span>
          </button>
        </nav>
      </div>

      {/* Right Controls */}
      <div className="flex items-center space-x-4">
        {/* User Pill */}
        <div className="flex items-center space-x-2.5 pl-3 border-l border-gray-800">
          <div className="w-8 h-8 rounded-full bg-amber-400 text-black font-bold text-xs flex items-center justify-center shadow-sm">
            {userInitials}
          </div>
          <span className="text-sm font-medium text-white hidden sm:inline">
            {userName}
          </span>
          <button
            onClick={handleLogout}
            title="Sign out"
            className="text-gray-400 hover:text-red-400 text-xs ml-2 p-1.5 rounded hover:bg-gray-800/60 transition"
          >
            ⏻
          </button>
        </div>
      </div>
    </header>
  );
};

export default Navbar;
