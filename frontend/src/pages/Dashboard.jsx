import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { getPolls } from '../services/api';

const Dashboard = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('all');

  // Local storage-la irundhu logged-in user eduthukrom
  const storedUser = JSON.parse(localStorage.getItem('user') || '{}');
  const userName = storedUser.name || 'Alex Morgan';
  const userInitials =
    userName
      .split(' ')
      .map((n) => n[0])
      .join('')
      .substring(0, 2)
      .toUpperCase() || 'AM';

  const [polls, setPolls] = useState([]);
  const [pollsError, setPollsError] = useState('');

  useEffect(() => {
    let cancelled = false;

    const loadPolls = async () => {
      try {
        const { data } = await getPolls();
        if (!cancelled) setPolls(Array.isArray(data) ? data : []);
      } catch (err) {
        if (!cancelled) {
          if (err.response?.status === 401) {
            navigate('/login');
            return;
          }
          setPollsError(err.response?.data?.message || 'Could not load polls.');
        }
      }
    };

    loadPolls();
    return () => {
      cancelled = true;
    };
  }, [navigate]);

  const [notifications, setNotifications] = useState([
    {
      id: 1,
      type: 'VOTING REMINDER',
      time: '2 min ago',
      title: 'Your vote is still pending',
      desc: "Your vote is still pending on 'MBA vs Job'. Cast it before the decision closes.",
      icon: '🔔',
      read: false,
    },
    {
      id: 2,
      type: 'NEW COMMENT',
      time: '18 min ago',
      title: 'New activity on your decision',
      desc: "Someone commented on your decision, 'Choose our next team offsite'.",
      icon: '💬',
      read: false,
    },
    {
      id: 3,
      type: 'POLL COMPLETED',
      time: '1 hour ago',
      title: 'Your poll has closed',
      desc: "The poll 'iPhone vs Samsung' has been completed. The final result is ready.",
      icon: '📊',
      read: false,
    },
    {
      id: 4,
      type: 'COMMUNITY INVITATION',
      time: '3 hours ago',
      title: "You've received a community invitation",
      desc: "You have been invited to join the 'Product Leaders' community.",
      icon: '👥',
      read: true,
    },
  ]);

  const markAllAsRead = () => {
    setNotifications(notifications.map((n) => ({ ...n, read: true })));
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/login');
  };

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <div className="min-h-screen bg-[#0d0f12] text-gray-200 font-sans">
      {/* Top Navigation Bar */}
      <header className="h-16 border-b border-gray-800/80 px-6 flex items-center justify-between bg-[#0d0f12]/90 sticky top-0 z-50 backdrop-blur-md">
        {/* Left: Brand Logo & Main Nav */}
        <div className="flex items-center space-x-8">
          <div className="flex items-center space-x-2.5">
            <div className="w-7 h-7 rounded-lg bg-amber-400 flex items-center justify-center font-bold text-black text-sm shadow-md shadow-amber-400/20">
              ✓
            </div>
            <span className="text-lg font-bold tracking-tight text-white">DecisionHub</span>
          </div>

          <nav className="hidden md:flex items-center space-x-6 text-sm font-medium">
            <button className="flex items-center space-x-2 text-white hover:text-amber-400 transition">
              <span>⊞</span>
              <span>Dashboard</span>
            </button>
            <button className="flex items-center space-x-2 text-gray-400 hover:text-white transition">
              <span>✓</span>
              <span>Decisions</span>
            </button>
            <button className="flex items-center space-x-2 text-gray-400 hover:text-white transition">
              <span>👥</span>
              <span>Communities</span>
            </button>
          </nav>
        </div>

        {/* Right: Actions, Notifications & Profile */}
        <div className="flex items-center space-x-4">
          {/* Notification Icon */}
          <div className="relative cursor-pointer p-2 rounded-full hover:bg-gray-800 transition">
            <span className="text-gray-300 text-lg">🔔</span>
            {unreadCount > 0 && (
              <span className="absolute top-1 right-1 bg-amber-400 text-black text-[10px] font-extrabold w-4 h-4 rounded-full flex items-center justify-center">
                {unreadCount}
              </span>
            )}
          </div>

          {/* Search Icon */}
          <button className="p-2 rounded-full text-gray-400 hover:text-white hover:bg-gray-800 transition">
            🔍
          </button>

          {/* User Profile Pill */}
          <div className="flex items-center space-x-2.5 pl-2 border-l border-gray-800">
            <div className="w-8 h-8 rounded-full bg-amber-400 text-black font-bold text-xs flex items-center justify-center">
              {userInitials}
            </div>
            <span className="text-sm font-medium text-white hidden sm:inline">{userName}</span>
            <button
              onClick={handleLogout}
              title="Logout"
              className="text-gray-400 hover:text-red-400 text-xs ml-1 transition"
            >
              ⏻
            </button>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="max-w-5xl mx-auto px-6 py-8 space-y-6">
        {/* Polls loaded from the voting API (added for voting module) */}
        <section className="bg-[#13171e] border border-gray-800/80 rounded-2xl overflow-hidden shadow-xl">
          <div className="flex items-center justify-between px-6 py-4 border-b border-gray-800/60">
            <h2 className="text-xs font-bold uppercase tracking-wider text-gray-400">
              Open decisions
            </h2>
            <span className="text-xs text-gray-500">{polls.length} available</span>
          </div>
          {pollsError && (
            <div className="px-6 py-3 text-xs text-red-400 border-b border-gray-800/60">
              {pollsError}
            </div>
          )}
          <div className="divide-y divide-gray-800/50">
            {polls.length === 0 && !pollsError ? (
              <div className="px-6 py-5 text-sm text-gray-500">No polls available.</div>
            ) : (
              polls.map((poll) => (
                <Link
                  key={poll.id}
                  to={`/polls/${poll.id}`}
                  className="flex items-center justify-between px-6 py-4 hover:bg-gray-800/20 transition group"
                >
                  <div>
                    <div className="text-[10px] uppercase tracking-wider font-bold text-amber-400">
                      {poll.choiceType === 'MULTIPLE' ? 'Multiple choice' : 'Single choice'}
                      {poll.hasVoted ? ' • Voted' : ''}
                    </div>
                    <div className="text-sm font-semibold text-white mt-1">{poll.title}</div>
                    {poll.description && (
                      <div className="text-xs text-gray-400 mt-1">{poll.description}</div>
                    )}
                  </div>
                  <span className="text-gray-500 group-hover:text-amber-400 transition">›</span>
                </Link>
              ))
            )}
          </div>
        </section>

        {/* Notification Filter Controls */}
        <div className="bg-[#13171e] border border-gray-800/80 rounded-2xl overflow-hidden shadow-xl">
          <div className="flex items-center justify-between px-6 py-4 border-b border-gray-800/60">
            {/* Filter Pills */}
            <div className="flex items-center space-x-2 text-xs font-semibold">
              <button
                onClick={() => setActiveTab('all')}
                className={`px-3 py-1.5 rounded-lg flex items-center space-x-1.5 transition ${
                  activeTab === 'all' ? 'bg-gray-800 text-white' : 'text-gray-400 hover:text-white'
                }`}
              >
                <span>All</span>
                <span className="bg-amber-400 text-black text-[10px] px-1.5 py-0.2 rounded-full font-bold">
                  {notifications.length}
                </span>
              </button>

              <button
                onClick={() => setActiveTab('unread')}
                className={`px-3 py-1.5 rounded-lg flex items-center space-x-1.5 transition ${
                  activeTab === 'unread'
                    ? 'bg-gray-800 text-white'
                    : 'text-gray-400 hover:text-white'
                }`}
              >
                <span>Unread</span>
                <span className="text-gray-400 text-[10px]">{unreadCount}</span>
              </button>

              <button
                onClick={() => setActiveTab('read')}
                className={`px-3 py-1.5 rounded-lg flex items-center space-x-1.5 transition ${
                  activeTab === 'read' ? 'bg-gray-800 text-white' : 'text-gray-400 hover:text-white'
                }`}
              >
                <span>Read</span>
                <span className="text-gray-400 text-[10px]">{notifications.length - unreadCount}</span>
              </button>
            </div>

            {/* Mark all as read */}
            <button
              onClick={markAllAsRead}
              className="text-xs font-bold text-amber-400 hover:text-amber-300 flex items-center space-x-1 transition"
            >
              <span>✓</span>
              <span>Mark all as read</span>
            </button>
          </div>

          {/* Notifications List */}
          <div className="divide-y divide-gray-800/50">
            {notifications
              .filter((n) => {
                if (activeTab === 'unread') return !n.read;
                if (activeTab === 'read') return n.read;
                return true;
              })
              .map((item) => (
                <div
                  key={item.id}
                  className={`p-6 flex items-start justify-between transition hover:bg-gray-800/20 relative group ${
                    !item.read
                      ? 'border-l-2 border-amber-400 bg-amber-400/[0.01]'
                      : 'border-l-2 border-transparent'
                  }`}
                >
                  <div className="flex items-start space-x-4">
                    {/* Icon container */}
                    <div className="w-10 h-10 rounded-xl bg-gray-900 border border-gray-800 flex items-center justify-center text-amber-400 text-base">
                      {item.icon}
                    </div>

                    {/* Content */}
                    <div className="space-y-1">
                      <div className="flex items-center space-x-2 text-[10px] tracking-wider uppercase font-bold text-amber-400">
                        <span>{item.type}</span>
                        <span className="text-gray-500">•</span>
                        <span className="text-gray-500 lowercase">{item.time}</span>
                      </div>
                      <h3 className="text-sm font-semibold text-white">{item.title}</h3>
                      <p className="text-xs text-gray-400 max-w-2xl leading-relaxed">{item.desc}</p>
                    </div>
                  </div>

                  {/* Indicator & Arrow */}
                  <div className="flex items-center space-x-3 text-gray-500 group-hover:text-amber-400 transition cursor-pointer">
                    {!item.read && <span className="w-1.5 h-3 rounded-full bg-amber-400 block" />}
                    <span className="text-sm">›</span>
                  </div>
                </div>
              ))}
          </div>
        </div>
      </main>
    </div>
  );
};

export default Dashboard;
