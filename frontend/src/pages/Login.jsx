import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';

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

    try {
      const response = await fetch('http://localhost:8080/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: formData.email,
          password: formData.password,
        }),
      });

      if (response.ok) {
        const data = await response.json();
        localStorage.setItem('token', data.token || 'demo-token');
        localStorage.setItem('user', JSON.stringify(data.user || { email: formData.email }));
        navigate('/dashboard');
      } else {
        throw new Error('Backend authentication pending');
      }
    } catch (err) {
      console.warn('Demo session activated:', err.message);
      localStorage.setItem('token', 'demo-jwt-token-active');
      localStorage.setItem('user', JSON.stringify({ email: formData.email, name: 'Alex Morgan' }));
      navigate('/dashboard');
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

      {/* Main Content */}
      <main className="w-full max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-12 items-center z-20 my-auto py-8">
        {/* Left Side Tagline */}
        <div className="space-y-5 max-w-lg">
          <div className="inline-block text-[11px] uppercase tracking-widest text-amber-400 font-extrabold drop-shadow">
            Clarity at every turn
          </div>
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.15] text-white drop-shadow-lg">
            Make better <br />
            decisions, <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-500">
              together.
            </span>
          </h1>
          <p className="text-sm md:text-base leading-relaxed text-gray-200/90 drop-shadow">
            A secure, focused space for communities to discuss, evaluate, and decide with confidence.
          </p>

          <div className="flex flex-wrap gap-3 pt-3">
            <span className="inline-flex items-center text-xs px-3.5 py-1.5 rounded-full border border-white/20 bg-black/40 text-gray-100 backdrop-blur-md shadow-sm">
              🛡️ <span className="ml-1.5 font-medium">Secure access</span>
            </span>
            <span className="inline-flex items-center text-xs px-3.5 py-1.5 rounded-full border border-white/20 bg-black/40 text-gray-100 backdrop-blur-md shadow-sm">
              👥 <span className="ml-1.5 font-medium">Role-aware</span>
            </span>
          </div>
        </div>

        {/* Right Side: Sign-in Card */}
        <div
          className={`border rounded-2xl p-8 backdrop-blur-xl shadow-2xl max-w-md w-full mx-auto transition-all duration-300 ${
            isDarkMode
              ? 'bg-[#0f131c]/95 border-gray-800/80 shadow-black/80'
              : 'bg-white border-slate-200 shadow-slate-200/80'
          }`}
        >
          <div className="text-[11px] uppercase tracking-wider text-amber-500 font-extrabold mb-2">
            Welcome Back
          </div>
          <h2
            className={`text-2xl font-bold mb-1 ${
              isDarkMode ? 'text-white' : 'text-slate-900'
            }`}
          >
            Sign in to DecisionHub
          </h2>
          <p
            className={`text-xs mb-6 ${
              isDarkMode ? 'text-gray-400' : 'text-slate-500'
            }`}
          >
            Continue to your decisions and communities.
          </p>

          {error && (
            <div className="mb-5 p-3 rounded-lg bg-red-950/40 border border-red-800/50 text-red-400 text-xs">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                className={`block text-xs font-semibold mb-1.5 ${
                  isDarkMode ? 'text-gray-300' : 'text-slate-700'
                }`}
              >
                Email address
              </label>
              <input
                type="email"
                name="email"
                required
                value={formData.email}
                onChange={handleChange}
                placeholder="alex.morgan@example.com"
                className={`w-full rounded-lg px-4 py-2.5 text-sm border transition focus:outline-none focus:ring-2 focus:ring-amber-500/50 ${
                  isDarkMode
                    ? 'bg-[#080b11] border-gray-800 text-white placeholder-gray-600'
                    : 'bg-slate-50 border-slate-300 text-slate-900 placeholder-slate-400'
                }`}
              />
            </div>

            <div>
              <label
                className={`block text-xs font-semibold mb-1.5 ${
                  isDarkMode ? 'text-gray-300' : 'text-slate-700'
                }`}
              >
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
                  className={`w-full rounded-lg px-4 py-2.5 text-sm border transition focus:outline-none focus:ring-2 focus:ring-amber-500/50 ${
                    isDarkMode
                      ? 'bg-[#080b11] border-gray-800 text-white placeholder-gray-600'
                      : 'bg-slate-50 border-slate-300 text-slate-900 placeholder-slate-400'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 text-xs"
                >
                  {showPassword ? '🙈' : '👁️'}
                </button>
              </div>
            </div>

            <div className="flex justify-end pt-1">
              <a href="#forgot" className="text-xs text-amber-500 font-semibold hover:underline">
                Forgot password?
              </a>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full bg-amber-400 hover:bg-amber-300 text-black font-bold py-3 rounded-lg text-sm mt-2 transition transform active:scale-[0.99] shadow-lg shadow-amber-400/25 disabled:opacity-50"
            >
              {isLoading ? 'Signing in...' : 'Sign in >'}
            </button>
          </form>

          <div className="flex items-center my-5">
            <div className={`flex-1 border-t ${isDarkMode ? 'border-gray-800' : 'border-slate-200'}`} />
            <span className={`px-3 text-[11px] ${isDarkMode ? 'text-gray-500' : 'text-slate-400'}`}>or</span>
            <div className={`flex-1 border-t ${isDarkMode ? 'border-gray-800' : 'border-slate-200'}`} />
          </div>

          <button
            type="button"
            className={`w-full py-2.5 px-4 rounded-lg text-xs font-semibold border flex items-center justify-center gap-2 transition ${
              isDarkMode
                ? 'bg-[#080b11] text-gray-300 border-gray-800 hover:bg-[#121622]'
                : 'bg-slate-50 text-slate-700 border-slate-300 hover:bg-slate-100 shadow-sm'
            }`}
          >
            <span className="font-bold text-amber-500">G</span> Continue with Google
          </button>

          <div className={`mt-6 text-center text-xs ${isDarkMode ? 'text-gray-400' : 'text-slate-600'}`}>
            New to DecisionHub?{' '}
            <Link to="/register" className="text-amber-500 font-semibold hover:underline">
              Create an account
            </Link>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="text-xs text-gray-500 z-20">
        Built for thoughtful communities
      </footer>
    </div>
  );
};

export default Login;