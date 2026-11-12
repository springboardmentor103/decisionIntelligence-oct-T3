import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { loginUser } from '../services/api';

const Login = () => {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    email: '',
    password: '',
  });

  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState(true);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');
    localStorage.removeItem('token');
    localStorage.removeItem('user');

    try {
      const { data } = await loginUser({
        email: formData.email,
        password: formData.password,
      });
      if (!data.token || !data.user?.name || !data.user?.email) {
        throw new Error('The server returned an incomplete login response.');
      }
      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
      navigate('/dashboard');
    } catch (err) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      setError(
        err.response?.data?.message ||
          err.message ||
          'Unable to sign in. Check your credentials and try again.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div
      className={`min-h-screen w-full flex flex-col justify-between px-8 py-6 relative overflow-hidden transition-colors duration-300 font-sans ${
        isDarkMode ? 'bg-[#06080d] text-white' : 'bg-[#f4f6fa] text-slate-900'
      }`}
    >
      {/* Globe Background Section */}
      <div className="absolute top-0 left-0 bottom-0 w-[58%] pointer-events-none select-none overflow-hidden hidden md:block">
        <img
          src="https://media.licdn.com/dms/image/v2/D4E10AQHwlthU5b9lwg/image-shrink_800/B4EaDGWpkoHAAg-/0/1790034221594?e=2147483647&v=beta&t=Ky1OWpvFCZheWgxg5-cTCLaUVTtc23w6IsqPca31X0M"
          alt="DecisionHub Globe Theme"
          className="absolute top-1/2 left-[-20%] -translate-y-1/2 w-[740px] h-[740px] object-cover rounded-full contrast-125 brightness-95"
        />

        {/* Smooth Blend to Right Side */}
        <div
          className={`absolute inset-0 bg-gradient-to-r ${
            isDarkMode
              ? 'from-transparent via-transparent to-[#06080d]'
              : 'from-transparent via-transparent to-[#f4f6fa]'
          }`}
        />
      </div>

      {/* Header */}
      <header className="flex items-center justify-between z-20 w-full">
        <div className="flex items-center space-x-3">
          <div className="w-8 h-8 rounded-lg bg-amber-400 flex items-center justify-center font-bold text-black text-base shadow-md shadow-amber-400/30">
            ✓
          </div>
          <span className="text-xl font-bold tracking-tight text-white drop-shadow-md">
            DecisionHub
          </span>
        </div>

        {/* Theme Toggle Button */}
        <button
          type="button"
          onClick={() => setIsDarkMode(!isDarkMode)}
          className={`px-3.5 py-1.5 rounded-full text-xs font-semibold flex items-center gap-2 border transition shadow-sm ${
            isDarkMode
              ? 'bg-[#121620] text-amber-300 border-amber-400/30 hover:bg-[#1a202e]'
              : 'bg-white text-slate-800 border-slate-300 hover:bg-slate-50'
          }`}
        >
          <span className="w-2 h-2 rounded-full bg-amber-400"></span>
          {isDarkMode ? 'Light Mode' : 'Dark Mode'}
        </button>
      </header>

      {/* Main Content Section */}
      <main className="flex flex-1 items-center justify-end z-10 w-full max-w-6xl mx-auto">
        {/* Login Card */}
        <div
          className={`w-full max-w-[360px] rounded-[14px] p-6 border backdrop-blur-xl shadow-2xl transition-colors ${
            isDarkMode
              ? 'bg-[#11151f]/95 border-gray-800/80'
              : 'bg-white/95 border-slate-200'
          }`}
        >
          <div className="text-[10px] uppercase tracking-widest text-amber-400 font-bold mb-1.5">
            Welcome Back
          </div>
          <h2 className="text-2xl font-bold text-white mb-1">Sign in</h2>
          <p className="text-[11px] text-gray-400 mb-5">
            Access decisions, polls, and community insights.
          </p>

          {error && (
            <div className="mb-4 p-2.5 rounded-lg bg-red-950/40 border border-red-800/50 text-red-400 text-[11px]">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-[11px] font-semibold text-gray-300 mb-1.5">
                Email address
              </label>
              <input
                type="email"
                name="email"
                required
                value={formData.email}
                onChange={handleChange}
                placeholder="you@example.com"
                className={`w-full rounded-lg px-4 py-2.5 text-sm border transition focus:outline-none focus:ring-2 focus:ring-amber-500/50 ${
                  isDarkMode
                    ? 'bg-[#080b11] border-gray-800 text-white placeholder-gray-600'
                    : 'bg-slate-50 border-slate-300 text-slate-900 placeholder-slate-400'
                }`}
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-gray-300 mb-1.5">
                Password
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  required
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="••••••••••••"
                  className="w-full bg-[#090c13] border border-gray-800 rounded-lg px-3.5 py-2.5 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-amber-500/70 focus:ring-1 focus:ring-amber-500/40 transition"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-200 text-xs"
                >
                  {showPassword ? '🙈' : '👁'}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between text-[11px] text-gray-400 pt-0.5">
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  className="accent-amber-400 rounded w-3 h-3"
                  defaultChecked
                />
                Remember me
              </label>
              <Link to="/forgot-password" size="sm" className="hover:text-amber-300 transition">
                Forgot password?
              </Link>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full bg-amber-400 hover:bg-amber-300 text-black font-bold py-2.5 rounded-lg text-xs transition transform active:scale-[0.99] shadow-lg shadow-amber-400/25 disabled:opacity-50 mt-1"
            >
              {isLoading ? 'Signing in...' : 'Sign in >'}
            </button>
          </form>

          <p className="text-center text-[11px] text-gray-400 mt-5">
            Don&apos;t have an account?{' '}
            <Link to="/register" className="text-amber-400 hover:text-amber-300 font-semibold transition">
              Create account
            </Link>
          </p>

          {/* Bottom Info Pills */}
          <div className="grid grid-cols-2 gap-2 mt-5 pt-4 border-t border-gray-800/70 text-[10px]">
            <div className="bg-[#090c13] border border-gray-800 rounded-lg p-2.5">
              <div className="flex items-center gap-1.5 font-semibold text-white">
                <span className="text-amber-400">🔒</span>
                Secure access
              </div>
              <div className="text-gray-500 mt-0.5 leading-tight">
                JWT-powered sessions
              </div>
            </div>
            <div className="bg-[#090c13] border border-gray-800 rounded-lg p-2.5">
              <div className="flex items-center gap-1.5 font-semibold text-white">
                <span className="text-amber-400">👥</span>
                Community trust
              </div>
              <div className="text-gray-500 mt-0.5 leading-tight">
                Votes, polls, decisions
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="flex items-center justify-between text-[10px] text-gray-500 z-10 w-full mt-4">
        <div className="flex items-center gap-2">
          <span className="w-1.5 h-1.5 rounded-full bg-amber-400"></span>
          Built for thoughtful communities
        </div>
        <div className="flex items-center gap-4">
          <span>Privacy</span>
          <span>Terms</span>
          <span>Support</span>
        </div>
      </footer>
    </div>
  );
};

export default Login;
