import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';

const Register = () => {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
  });

  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setIsLoading(true);
    setError('');

    const payload = {
      name: formData.name,
      email: formData.email,
      password: formData.password,
    };

    try {
      const response = await fetch('http://localhost:8080/api/auth/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      if (response.ok) {
        navigate('/login');
      } else {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || 'Registration failed');
      }
    } catch (err) {
      console.warn('Backend server not ready yet. Activating mock flow for demo:', err.message);
      // Fallback: saves user details locally and routes to Login
      localStorage.setItem('registered_user', JSON.stringify({ name: formData.name, email: formData.email }));
      navigate('/login');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0a0d14] text-white flex flex-col justify-between px-6 py-8 relative overflow-hidden font-sans">
      {/* Background Glow Arc */}
      <div className="absolute top-1/2 left-1/3 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[700px] rounded-full bg-gradient-to-tr from-amber-600/15 via-transparent to-transparent blur-3xl pointer-events-none" />

      {/* Header Logo */}
      <div className="flex items-center space-x-3 z-10">
        <div className="w-8 h-8 rounded-lg bg-amber-500 flex items-center justify-center font-bold text-black text-lg shadow-md shadow-amber-500/20">
          ✓
        </div>
        <span className="text-xl font-bold tracking-tight text-white">DecisionHub</span>
      </div>

      {/* Main Container */}
      <div className="max-w-6xl w-full mx-auto grid grid-cols-1 lg:grid-cols-2 gap-12 items-center z-10 my-8">
        {/* Left Side Content */}
        <div className="space-y-6">
          <div className="inline-block text-xs uppercase tracking-widest text-amber-400 font-semibold">
            Join the platform
          </div>
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-extrabold tracking-tight leading-tight">
            Start shaping outcomes, <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-500">
              seamlessly.
            </span>
          </h1>
          <p className="text-gray-400 text-sm md:text-base max-w-md leading-relaxed">
            Create an account to participate in collaborative decision-making and community polling.
          </p>

          <div className="flex flex-wrap gap-4 pt-4">
            <span className="inline-flex items-center text-xs text-gray-300 bg-gray-900/80 border border-gray-800 px-3.5 py-1.5 rounded-full">
              <span className="w-2 h-2 rounded-full bg-blue-500 mr-2"></span>
              Verified accounts
            </span>
            <span className="inline-flex items-center text-xs text-gray-300 bg-gray-900/80 border border-gray-800 px-3.5 py-1.5 rounded-full">
              <span className="w-2 h-2 rounded-full bg-amber-500 mr-2"></span>
              Instant access
            </span>
          </div>
        </div>

        {/* Right Side Register Card */}
        <div className="bg-[#10141e]/90 border border-gray-800/80 rounded-2xl p-8 backdrop-blur-xl shadow-2xl max-w-md w-full mx-auto">
          <div className="text-xs uppercase tracking-wider text-amber-500 font-bold mb-2">
            Get Started
          </div>
          <h2 className="text-2xl font-bold text-white mb-1">Create an account</h2>
          <p className="text-gray-400 text-xs mb-6">
            Join communities and start voting on decisions.
          </p>

          {error && (
            <div className="mb-5 p-3 rounded-lg bg-red-950/40 border border-red-800/50 text-red-400 text-xs">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-gray-300 mb-1.5">
                Full Name
              </label>
              <input
                type="text"
                name="name"
                required
                value={formData.name}
                onChange={handleChange}
                placeholder="Arshiya"
                className="w-full bg-[#090c13] border border-gray-800 rounded-lg px-4 py-2.5 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-amber-500/60 focus:ring-1 focus:ring-amber-500/60 transition"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-300 mb-1.5">
                Email address
              </label>
              <input
                type="email"
                name="email"
                required
                value={formData.email}
                onChange={handleChange}
                placeholder="arshiya2668@gmail.com"
                className="w-full bg-[#090c13] border border-gray-800 rounded-lg px-4 py-2.5 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-amber-500/60 focus:ring-1 focus:ring-amber-500/60 transition"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-300 mb-1.5">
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
                  className="w-full bg-[#090c13] border border-gray-800 rounded-lg px-4 py-2.5 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-amber-500/60 focus:ring-1 focus:ring-amber-500/60 transition"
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

            <div>
              <label className="block text-xs font-medium text-gray-300 mb-1.5">
                Confirm Password
              </label>
              <input
                type="password"
                name="confirmPassword"
                required
                value={formData.confirmPassword}
                onChange={handleChange}
                placeholder="••••••••••••"
                className="w-full bg-[#090c13] border border-gray-800 rounded-lg px-4 py-2.5 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-amber-500/60 focus:ring-1 focus:ring-amber-500/60 transition"
              />
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-black font-semibold py-3 rounded-lg text-sm mt-2 transition transform active:scale-[0.99] shadow-lg shadow-amber-500/20 disabled:opacity-50"
            >
              {isLoading ? 'Creating account...' : 'Create account >'}
            </button>
          </form>

          <div className="mt-6 text-center text-xs text-gray-400">
            Already have an account?{' '}
            <Link to="/login" className="text-amber-400 hover:underline font-medium">
              Sign in
            </Link>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="text-xs text-gray-600 z-10">
        Built for thoughtful communities
      </div>
    </div>
  );
};

export default Register;