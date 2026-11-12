import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import decisionService from '../services/decisionService';
import { getPolls } from '../services/api';
const Dashboard = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('all');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('newest');
  const [toastMessage, setToastMessage] = useState('');
  const [decisions, setDecisions] = useState([]);
  const [decisionsError, setDecisionsError] = useState('');

  const storedUser = JSON.parse(localStorage.getItem('user') || '{}');
  const userName = storedUser.name || storedUser.email || 'User';
  const userInitials =
    userName
      .trim()
      .split(' ')
      .filter(Boolean)
      .map((n) => n[0])
      .join('')
      .substring(0, 2)
      .toUpperCase() || 'U';

  // Trigger floating toast notification
  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage('');
    }, 3000);
  };

  useEffect(() => {
    const fetchDecisions = async () => {
      try {
        const saved = await decisionService.getDecisions();
        const normalized = saved.map((decision) => {
          const options = (decision.options || []).map((option) => (
            typeof option === 'string'
              ? { optionText: option, voteCount: 0 }
              : option
          ));
          return {
            ...decision,
            category: decision.category?.name || decision.category || 'General',
            options,
            votes: Object.fromEntries(
              options.map((option) => [option.optionText, option.voteCount || 0])
            ),
            userVoted: null,
            status: decision.status || 'ACTIVE',
          };
        });
        setDecisions(normalized);
      } catch (err) {
        if (err.response?.status === 401) {
          localStorage.removeItem('token');
          localStorage.removeItem('user');
          navigate('/login', { replace: true });
          return;
        }
        setDecisionsError(
          err.response?.data?.message ||
          (typeof err.response?.data === 'string' ? err.response.data : null) ||
          err.message ||
          'Unable to load decisions from the server.'
        );
      }
    };

    fetchDecisions();
  }, [navigate]);

  const [polls, setPolls] = useState([]);
  const [pollsError, setPollsError] = useState('');

  useEffect(() => {
    let cancelled = false;
    getPolls()
      .then(({ data }) => {
        if (!cancelled) setPolls(Array.isArray(data) ? data : []);
      })
      .catch((err) => {
        if (!cancelled) {
          if (err.response?.status === 401) {
            navigate('/login');
            return;
          }
          setPollsError(err.response?.data?.message || 'Could not load polls.');
        }
      });

    return () => {
      cancelled = true;
    };
  }, [navigate]);

  // Vote cast handler
  const handleVote = async (decisionIdx, optionText, optionId) => {
    const target = decisions[decisionIdx];
    if (!target || target.userVoted || target.status === 'CLOSED') return;

    const backendDecisionId = target.id || target.decisionId;
    if (!backendDecisionId || !optionId) {
      showToast('This decision is missing its server ID or option ID.');
      return;
    }

    try {
      await decisionService.castVote(backendDecisionId, optionId);
      setDecisions((current) => current.map((decision, index) => {
        if (index !== decisionIdx) return decision;
        return {
          ...decision,
          votes: {
            ...decision.votes,
            [optionText]: (decision.votes?.[optionText] || 0) + 1,
          },
          userVoted: optionText,
        };
      }));
      showToast(`✓ Vote recorded for "${optionText}"`);
    } catch (err) {
      if (err.response?.status === 401) {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        navigate('/login', { replace: true });
        return;
      }
      showToast(
        err.response?.data?.message ||
        (typeof err.response?.data === 'string' ? err.response.data : null) ||
        err.message ||
        'Unable to submit your vote.'
      );
    }
  };

  const handleCloseDecision = async (index) => {
    const decision = decisions[index];
    const newStatus = decision.status === 'CLOSED' ? 'ACTIVE' : 'CLOSED';
    try {
      await decisionService.updateDecision(decision.id, { status: newStatus });
      setDecisions((current) => current.map((item, itemIndex) => (
        itemIndex === index ? { ...item, status: newStatus } : item
      )));
      showToast(`Poll status updated to ${newStatus}`);
    } catch (err) {
      showToast(err.response?.data?.message || 'Unable to update this decision.');
    }
  };

  const handleDeleteDecision = async (index) => {
    const decision = decisions[index];
    try {
      await decisionService.deleteDecision(decision.id);
      setDecisions((current) => current.filter((item) => item.id !== decision.id));
      showToast('Decision board deleted');
    } catch (err) {
      showToast(err.response?.data?.message || 'Unable to delete this decision.');
    }
  };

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
    showToast('All notifications marked as read');
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/login');
  };

  const unreadCount = notifications.filter((n) => !n.read).length;
  const categories = ['All', 'Career', 'Education', 'Technology', 'Travel', 'Finance', 'Lifestyle'];

  // Filter & Search Logic
  const filteredAndSortedDecisions = decisions
    .map((item, originalIndex) => ({ ...item, originalIndex }))
    .filter((item) => {
      const matchesCategory = selectedCategory === 'All' || item.category === selectedCategory;
      const matchesSearch =
        item.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (item.description && item.description.toLowerCase().includes(searchQuery.toLowerCase()));
      return matchesCategory && matchesSearch;
    })
    .sort((a, b) => {
      const votesA = Object.values(a.votes || {}).reduce((sum, v) => sum + v, 0);
      const votesB = Object.values(b.votes || {}).reduce((sum, v) => sum + v, 0);

      if (sortBy === 'votes') {
        return votesB - votesA;
      }
      // Default: Newest first
      return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
    });

  return (
    <div className="min-h-screen bg-[#0d0f12] text-gray-200 font-sans pb-16">
      {/* Toast Notification Container */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-[#1a1f29] border border-amber-400/50 text-white text-xs font-semibold px-4 py-3 rounded-xl shadow-2xl flex items-center gap-2 animate-bounce">
          <span className="text-amber-400 text-sm">✦</span>
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Top Header */}
      <header className="h-16 border-b border-gray-800/80 px-6 flex items-center justify-between bg-[#0d0f12]/90 sticky top-0 z-50 backdrop-blur-md">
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
            <button onClick={() => navigate('/communities')} className="flex items-center space-x-2 text-gray-400 hover:text-white transition">
              <span>✓</span>
              <span>Decisions</span>
            </button>
            <button onClick={() => navigate('/communities')} className="flex items-center space-x-2 text-gray-400 hover:text-white transition">
              <span>👥</span>
              <span>Communities</span>
            </button>

            <Link
              to="/create-decision"
              className="bg-amber-400 hover:bg-amber-300 text-gray-950 font-bold px-3 py-1.5 rounded-lg text-xs transition shadow-sm flex items-center gap-1.5 active:scale-95 ml-2"
            >
              <span className="text-sm font-extrabold">+</span>
              <span>Create Decision</span>
            </Link>
          </nav>
        </div>

        <div className="flex items-center space-x-4">
          <div className="relative cursor-pointer p-2 rounded-full hover:bg-gray-800 transition">
            <span className="text-gray-300 text-lg">🔔</span>
            {unreadCount > 0 && (
              <span className="absolute top-1 right-1 bg-amber-400 text-black text-[10px] font-extrabold w-4 h-4 rounded-full flex items-center justify-center">
                {unreadCount}
              </span>
            )}
          </div>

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
      <main className="max-w-6xl mx-auto px-6 py-8 space-y-10">
        {decisionsError && (
          <div className="p-3 rounded-lg bg-red-950/40 border border-red-800/50 text-red-400 text-sm">
            {decisionsError}
          </div>
        )}
        
        {/* Section 1: Decision Boards */}
        <div>
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4">
            <div>
              <h2 className="text-lg font-bold text-white tracking-tight flex items-center gap-2">
                <span>⚡</span> Active Decision Boards
              </h2>
              <p className="text-xs text-gray-400 mt-0.5">Filter by category, search keywords, or cast live consensus</p>
            </div>

            {/* Search Input & Sort Dropdown */}
            <div className="flex items-center gap-3">
              <div className="relative">
                <input
                  type="text"
                  placeholder="Search decisions..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="bg-[#13171e] border border-gray-800 rounded-xl px-3 py-1.5 pl-8 text-xs text-white focus:outline-none focus:border-amber-400 transition w-44 sm:w-56"
                />
                <span className="absolute left-2.5 top-2 text-xs text-gray-500">🔍</span>
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery('')}
                    className="absolute right-2.5 top-1.5 text-xs text-gray-500 hover:text-white"
                  >
                    ✕
                  </button>
                )}
              </div>

              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="bg-[#13171e] border border-gray-800 rounded-xl px-3 py-1.5 text-xs text-gray-300 focus:outline-none focus:border-amber-400 transition"
              >
                <option value="newest">Newest First</option>
                <option value="votes">Most Voted</option>
              </select>

              <Link
                to="/create-decision"
                className="bg-amber-400 hover:bg-amber-300 text-gray-950 font-bold px-3 py-1.5 rounded-xl text-xs transition shrink-0"
              >
                + New
              </Link>
            </div>
          </div>

          {/* Category Filter Pills */}
          <div className="flex items-center gap-2 overflow-x-auto pb-2 mb-4 scrollbar-none">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition ${
                  selectedCategory === cat
                    ? 'bg-amber-400 text-black shadow-sm shadow-amber-400/20'
                    : 'bg-[#13171e] text-gray-400 hover:text-white border border-gray-800'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {filteredAndSortedDecisions.length === 0 ? (
            <div className="bg-[#13171e] border border-gray-800/80 rounded-2xl p-10 text-center">
              <div className="w-12 h-12 rounded-2xl bg-amber-400/10 border border-amber-400/20 text-amber-400 text-xl flex items-center justify-center mx-auto mb-3">
                ⚖️
              </div>
              <h3 className="text-sm font-bold text-white">No Matching Decisions</h3>
              <p className="text-xs text-gray-400 max-w-sm mx-auto mt-1 mb-5">
                {searchQuery
                  ? `No decision boards found matching "${searchQuery}".`
                  : `No decision boards found in category "${selectedCategory}".`}
              </p>
              <button
                onClick={() => {
                  setSelectedCategory('All');
                  setSearchQuery('');
                }}
                className="inline-flex items-center gap-2 bg-gray-800 hover:bg-gray-700 text-white font-bold px-4 py-2 rounded-xl text-xs transition"
              >
                <span>Reset Filters</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredAndSortedDecisions.map((item) => {
                const totalVotes = Object.values(item.votes || {}).reduce((a, b) => a + b, 0);
                const isClosed = item.status === 'CLOSED';

                return (
                  <div
                    key={item.originalIndex}
                    className="bg-[#13171e] border border-gray-800/80 hover:border-gray-700 rounded-2xl p-5 transition flex flex-col justify-between shadow-lg relative group"
                  >
                    <div>
                      {/* Top Badges & Actions */}
                      <div className="flex items-center justify-between gap-2 mb-3">
                        <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-amber-400/10 text-amber-400 border border-amber-400/20">
                          {item.category || 'General'}
                        </span>
                        
                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => handleCloseDecision(item.originalIndex)}
                            title={isClosed ? 'Reopen Voting' : 'Close Poll'}
                            className={`text-[10px] font-bold px-2 py-0.5 rounded border transition ${
                              isClosed
                                ? 'bg-red-500/10 text-red-400 border-red-500/20'
                                : 'bg-emerald-400/10 text-emerald-400 border-emerald-400/20 hover:border-amber-400'
                            }`}
                          >
                            {item.status || 'ACTIVE'}
                          </button>
                          
                          <button
                            onClick={() => handleDeleteDecision(item.originalIndex)}
                            title="Delete Board"
                            className="text-gray-500 hover:text-red-400 text-xs p-1 transition"
                          >
                            🗑️
                          </button>
                        </div>
                      </div>

                      {/* Header */}
                      <h3 className="text-sm font-bold text-white mb-1.5 line-clamp-1">
                        {item.title}
                      </h3>
                      <p className="text-xs text-gray-400 mb-4 line-clamp-2 leading-relaxed">
                        {item.description || 'No description provided.'}
                      </p>

                      {/* Interactive Voting Options */}
                      <div className="space-y-2 mb-4">
                        {item.options &&
                          item.options.map((opt, oIdx) => {
                            const optVotes = item.votes?.[opt.optionText] || 0;
                            const percentage = totalVotes > 0 ? Math.round((optVotes / totalVotes) * 100) : 0;
                            const isChosen = item.userVoted === opt.optionText;

                            return (
                              <button
                                key={opt.id || oIdx}
                                onClick={() => handleVote(item.originalIndex, opt.optionText, opt.id)}
                                disabled={Boolean(item.userVoted) || isClosed}
                                className={`w-full text-left relative overflow-hidden rounded-xl border p-2.5 text-xs transition ${
                                  isChosen
                                    ? 'border-amber-400/80 bg-amber-400/10'
                                    : 'border-gray-800/80 bg-gray-900/60 hover:border-gray-700'
                                } ${isClosed ? 'cursor-not-allowed opacity-80' : ''}`}
                              >
                                {totalVotes > 0 && (
                                  <div
                                    className="absolute left-0 top-0 bottom-0 bg-amber-400/15 transition-all duration-500"
                                    style={{ width: `${percentage}%` }}
                                  />
                                )}

                                <div className="relative flex items-center justify-between z-10">
                                  <span className={`font-medium truncate ${isChosen ? 'text-amber-400 font-bold' : 'text-gray-300'}`}>
                                    {isChosen ? `✓ ${opt.optionText}` : opt.optionText}
                                  </span>
                                  <span className="text-[11px] font-bold text-gray-400 ml-2">
                                    {percentage}%
                                  </span>
                                </div>
                              </button>
                            );
                          })}
                      </div>
                    </div>

                    {/* Footer */}
                    <div className="pt-3 border-t border-gray-800/60 flex items-center justify-between text-[11px] text-gray-500">
                      <span>{totalVotes} total votes</span>
                      <span className="text-gray-400 font-medium">
                        {isClosed ? 'Voting Closed' : item.userVoted ? 'Voted' : 'Tap to vote'}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <section className="bg-[#13171e] border border-gray-800/80 rounded-2xl overflow-hidden shadow-xl">
          <div className="flex items-center justify-between px-6 py-4 border-b border-gray-800/60">
            <h2 className="text-xs font-bold uppercase tracking-wider text-gray-400">
              Open polls
            </h2>
            <span className="text-xs text-gray-500">{polls.length} available</span>
          </div>
          {pollsError && (
            <div className="px-6 py-3 text-xs text-red-400 border-b border-gray-800/60">
              {pollsError}
            </div>
          )}
          {!pollsError && polls.length === 0 && (
            <div className="px-6 py-5 text-sm text-gray-500">No polls available.</div>
          )}
          <div className="divide-y divide-gray-800/50">
            {polls.map((poll) => (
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
            ))}
          </div>
        </section>

        {/* Section 2: Notifications */}
        <div>
          <h2 className="text-lg font-bold text-white tracking-tight mb-4 flex items-center gap-2">
            <span>🔔</span> Activity & Notifications
          </h2>

          <div className="bg-[#13171e] border border-gray-800/80 rounded-2xl overflow-hidden shadow-xl">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-800/60">
              <div className="flex items-center space-x-2 text-xs font-semibold">
                <button
                  onClick={() => setActiveTab('all')}
                  className={`px-3 py-1.5 rounded-lg flex items-center space-x-1.5 transition ${
                    activeTab === 'all'
                      ? 'bg-gray-800 text-white'
                      : 'text-gray-400 hover:text-white'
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
                    activeTab === 'read'
                      ? 'bg-gray-800 text-white'
                      : 'text-gray-400 hover:text-white'
                  }`}
                >
                  <span>Read</span>
                  <span className="text-gray-400 text-[10px]">
                    {notifications.length - unreadCount}
                  </span>
                </button>
              </div>

              <button
                onClick={markAllAsRead}
                className="text-xs font-bold text-amber-400 hover:text-amber-300 flex items-center space-x-1 transition"
              >
                <span>✓</span>
                <span>Mark all as read</span>
              </button>
            </div>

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
                    className={`p-5 flex items-start justify-between transition hover:bg-gray-800/20 relative group ${
                      !item.read
                        ? 'border-l-2 border-amber-400 bg-amber-400/[0.01]'
                        : 'border-l-2 border-transparent'
                    }`}
                  >
                    <div className="flex items-start space-x-4">
                      <div className="w-9 h-9 rounded-xl bg-gray-900 border border-gray-800 flex items-center justify-center text-amber-400 text-sm">
                        {item.icon}
                      </div>
                      <div className="space-y-1">
                        <div className="flex items-center space-x-2 text-[10px] tracking-wider uppercase font-bold text-amber-400">
                          <span>{item.type}</span>
                          <span className="text-gray-500">•</span>
                          <span className="text-gray-500 lowercase">{item.time}</span>
                        </div>
                        <h3 className="text-sm font-semibold text-white">{item.title}</h3>
                        <p className="text-xs text-gray-400 max-w-2xl leading-relaxed">
                          {item.desc}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center space-x-3 text-gray-500 group-hover:text-amber-400 transition cursor-pointer">
                      {!item.read && <span className="w-1.5 h-3 rounded-full bg-amber-400 block" />}
                      <span className="text-sm">›</span>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        </div>

      </main>
    </div>
  );
};

export default Dashboard;
