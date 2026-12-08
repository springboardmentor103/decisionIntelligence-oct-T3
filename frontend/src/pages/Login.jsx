import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { loginUser } from '../services/api';
import useTheme from '../context/useTheme';
import ThemeToggle from '../components/ThemeToggle';
import { FieldError, FormAlert } from '../components/FormFeedback';
import { hasErrors, validateLogin } from '../utils/validation';
import { getApiErrorMessage } from '../utils/errors';
import { clearAuthStorage, safeSetItem } from '../utils/storage';

const Login = () => {
  const navigate = useNavigate();
  const { theme } = useTheme();
  const isDarkMode = theme === 'dark';

  const [formData, setFormData] = useState({
    email: '',
    password: '',
  });

  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [isLoading, setIsLoading] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((current) => ({
      ...current,
      [name]: value,
    }));
    setFieldErrors((current) => ({ ...current, [name]: '' }));
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isLoading) return;

    const nextErrors = validateLogin(formData);
    if (hasErrors(nextErrors)) {
      setFieldErrors(nextErrors);
      setError('Please fix the highlighted fields and try again.');
      return;
    }

    setIsLoading(true);
    setError('');
    setFieldErrors({});
    clearAuthStorage();

    try {
      const { data } = await loginUser({
        email: formData.email.trim(),
        password: formData.password,
      });
      if (!data?.token || !data?.user?.name || !data?.user?.email) {
        throw new Error('The server returned an incomplete login response.');
      }
      safeSetItem('token', data.token);
      safeSetItem('user', JSON.stringify(data.user));
      navigate('/dashboard');
    } catch (err) {
      clearAuthStorage();
      setError(
        getApiErrorMessage(
          err,
          'Unable to sign in. Check your credentials and try again.'
        )
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div
      className={`app-page min-h-screen w-full flex flex-col justify-between px-4 sm:px-8 py-6 relative overflow-x-hidden transition-colors duration-300 font-sans ${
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
        <ThemeToggle />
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

          <FormAlert type="error" message={error} onDismiss={() => setError('')} />

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div>
              <label htmlFor="login-email" className="block text-[11px] font-semibold text-gray-300 mb-1.5">
                Email address
              </label>
              <input
                id="login-email"
                type="email"
                name="email"
                required
                autoComplete="email"
                value={formData.email}
                onChange={handleChange}
                aria-invalid={Boolean(fieldErrors.email)}
                aria-describedby={fieldErrors.email ? 'login-email-error' : undefined}
                placeholder="you@example.com"
                className={`w-full rounded-lg px-4 py-2.5 text-sm border transition focus:outline-none focus:ring-2 focus:ring-amber-500/50 ${
                  fieldErrors.email ? 'border-red-700/70' : ''
                } ${
                  isDarkMode
                    ? 'bg-[#080b11] border-gray-800 text-white placeholder-gray-600'
                    : 'bg-slate-50 border-slate-300 text-slate-900 placeholder-slate-400'
                }`}
              />
              <FieldError id="login-email-error" message={fieldErrors.email} />
            </div>

            <div>
              <label htmlFor="login-password" className="block text-[11px] font-semibold text-gray-300 mb-1.5">
                Password
              </label>
              <div className="relative">
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  required
                  autoComplete="current-password"
                  value={formData.password}
                  onChange={handleChange}
                  aria-invalid={Boolean(fieldErrors.password)}
                  aria-describedby={fieldErrors.password ? 'login-password-error' : undefined}
                  placeholder="••••••••••••"
                  className={`w-full bg-[#090c13] border rounded-lg px-3.5 py-2.5 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-amber-500/70 focus:ring-1 focus:ring-amber-500/40 transition ${
                    fieldErrors.password ? 'border-red-700/70' : 'border-gray-800'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-200 text-xs"
                >
                  {showPassword ? '🙈' : '👁'}
                </button>
              </div>
              <FieldError id="login-password-error" message={fieldErrors.password} />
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
              <span
                title="Password recovery is not available yet."
                className="cursor-not-allowed opacity-70"
              >
                Forgot password?
              </span>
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
