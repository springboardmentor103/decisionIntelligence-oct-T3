import { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import decisionService from '../services/decisionService';
import { getChoiceType, getVotePercentage, normalizeDecision } from '../utils/voting';
import { getCurrentUserId, isAdmin } from '../utils/auth';
import { clearAuthStorage, getStoredUser } from '../utils/storage';
import { getApiErrorMessage } from '../utils/errors';
import { validateVoteSelection } from '../utils/validation';
import ThemeToggle from '../components/ThemeToggle';
import DiscussionSection from '../components/DiscussionSection';

const isDecisionOpen = (decision) =>
  decision?.status === 'ACTIVE'
  && (!decision.deadline || new Date(decision.deadline).getTime() > Date.now());

const getMyVoteStatus = async (decisionId, fallbackOptionIds = []) => {
  try {
    return {
      vote: await decisionService.getMyVote(decisionId),
      unavailable: false,
    };
  } catch (error) {
    if (error.response?.status === 401) throw error;
    return {
      vote: {
        optionIds: fallbackOptionIds,
        hasVoted: fallbackOptionIds.length > 0,
      },
      unavailable: true,
    };
  }
};

const Dashboard = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('all');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('newest');
  const [toastMessage, setToastMessage] = useState('');
  const [decisions, setDecisions] = useState([]);
  const [decisionsError, setDecisionsError] = useState('');
  const [voteStatusWarning, setVoteStatusWarning] = useState(false);
  const [decisionsLoading, setDecisionsLoading] = useState(true);
  const [voteSelections, setVoteSelections] = useState({});
  const [submittingVote, setSubmittingVote] = useState({});
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [deletingDecisionId, setDeletingDecisionId] = useState(null);
  const [updatingDecisionId, setUpdatingDecisionId] = useState(null);
  const [voteErrors, setVoteErrors] = useState({});
  const [decisionsReloadKey, setDecisionsReloadKey] = useState(0);
  const [openDiscussionId, setOpenDiscussionId] = useState(null);

  const toastTimerRef = useRef(null);
  const storedUser = getStoredUser();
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

  // Trigger floating toast notification, clearing any previous timer so a
  // fast sequence of messages cannot leave a stale timer behind.
  const showToast = (msg) => {
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    setToastMessage(msg);
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage('');
      toastTimerRef.current = null;
    }, 3000);
  };

  useEffect(
    () => () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    },
    []
  );

  useEffect(() => {
    let cancelled = false;
    const fetchDecisions = async () => {
      setDecisionsLoading(true);
      setDecisionsError('');
      try {
        const saved = await decisionService.getDecisions();
        const normalizedResults = await Promise.all(saved.map(async (decision) => {
          const [myVoteStatus, results] = await Promise.all([
            getMyVoteStatus(decision.id),
            decisionService.getResults(decision.id),
          ]);
          return {
            decision: {
              ...normalizeDecision(decision, results, myVoteStatus.vote.optionIds),
              category: decision.category?.name || decision.category || 'General',
              status: decision.status || 'ACTIVE',
            },
            voteStatusUnavailable: myVoteStatus.unavailable,
          };
        }));
        if (!cancelled) {
          setDecisions(normalizedResults.map((result) => result.decision));
          setVoteStatusWarning(normalizedResults.some((result) => result.voteStatusUnavailable));
        }
      } catch (err) {
        if (err.response?.status === 401) {
          clearAuthStorage();
          if (!cancelled) navigate('/login', { replace: true });
        } else if (!cancelled) {
          setDecisionsError(
            getApiErrorMessage(
              err,
              'Unable to load decisions from the server.'
            )
          );
        }
      } finally {
        if (!cancelled) setDecisionsLoading(false);
      }
    };

    fetchDecisions();
    return () => {
      cancelled = true;
    };
  }, [navigate, decisionsReloadKey]);

  const handleVoteToggle = (decisionId, optionId) => {
    const target = decisions.find((decision) => decision.id === decisionId);
    if (!target || target.hasVoted || !isDecisionOpen(target) || submittingVote[decisionId]) return;

    setVoteSelections((current) => {
      const selected = current[decisionId] || [];
      const next = getChoiceType(target.choiceType) === 'MULTIPLE'
        ? selected.includes(optionId)
          ? selected.filter((id) => id !== optionId)
          : [...selected, optionId]
        : [optionId];
      return { ...current, [decisionId]: next };
    });
    setVoteErrors((current) => ({ ...current, [decisionId]: '' }));
  };

  const handleVote = async (decisionId) => {
    const target = decisions.find((decision) => decision.id === decisionId);
    const optionIds = voteSelections[decisionId] || [];
    if (!target || target.hasVoted || !isDecisionOpen(target)
      || submittingVote[decisionId]) return;

    const selectionError = validateVoteSelection(optionIds, {
      choiceType: target.choiceType,
      availableOptionIds: (target.options || []).map((option) => option.id),
    });
    if (selectionError) {
      setVoteErrors((current) => ({ ...current, [decisionId]: selectionError }));
      return;
    }

    setVoteErrors((current) => ({ ...current, [decisionId]: '' }));
    setSubmittingVote((current) => ({ ...current, [decisionId]: true }));
    let voteSubmitted = false;
    try {
      await decisionService.castVote(decisionId, optionIds);
      voteSubmitted = true;
      const [myVoteStatus, results] = await Promise.all([
        getMyVoteStatus(decisionId, optionIds),
        decisionService.getResults(decisionId),
      ]);
      setDecisions((current) => current.map((decision) => (
        decision.id === decisionId
          ? normalizeDecision(decision, results, myVoteStatus.vote.optionIds)
          : decision
      )));
      if (myVoteStatus.unavailable) setVoteStatusWarning(true);
      setVoteSelections((current) => ({ ...current, [decisionId]: [] }));
      showToast('✓ Vote recorded');
    } catch (err) {
      if (err.response?.status === 401) {
        clearAuthStorage();
        navigate('/login', { replace: true });
        return;
      }
      const errorMessage = getApiErrorMessage(err, 'Unable to submit your vote.');
      showToast(voteSubmitted
        ? `Vote recorded, but results could not be refreshed: ${errorMessage}`
        : errorMessage);
    } finally {
      setSubmittingVote((current) => ({ ...current, [decisionId]: false }));
    }
  };

  const currentUserId = getCurrentUserId();
  const admin = isAdmin();
  const canDeleteDecision = (decision) =>
    admin ||
    (currentUserId != null &&
      Number(currentUserId) === Number(decision?.creatorId));
  // Status changes are presentation-gated to the creator/admin. The backend
  // PUT endpoint must still enforce this (tracked separately as a backend gap).
  const canManageDecision = (decision) => canDeleteDecision(decision);

  const handleCloseDecision = async (index) => {
    const decision = decisions[index];
    if (!canManageDecision(decision) || updatingDecisionId != null) return;

    const newStatus = decision.status === 'CLOSED' ? 'ACTIVE' : 'CLOSED';
    setUpdatingDecisionId(decision.id);
    try {
      await decisionService.updateDecision(decision.id, { status: newStatus });
      setDecisions((current) => current.map((item, itemIndex) => (
        itemIndex === index ? { ...item, status: newStatus } : item
      )));
      showToast(`Poll status updated to ${newStatus}`);
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Unable to update this decision.'));
    } finally {
      setUpdatingDecisionId(null);
    }
  };

  const handleDeleteDecision = async (index) => {
    const decision = decisions[index];
    if (!canDeleteDecision(decision)) {
      showToast('Only the poll creator or an administrator can delete this poll.');
      return;
    }

    const confirmed = window.confirm(
      `Delete "${decision.title}"? This will hide the poll from all users.`
    );
    if (!confirmed) return;

    setDeletingDecisionId(decision.id);
    try {
      await decisionService.deleteDecision(decision.id);
      setDecisions((current) => current.filter((item) => item.id !== decision.id));
      showToast('Poll deleted successfully');
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Unable to delete this poll.'));
    } finally {
      setDeletingDecisionId(null);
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
    clearAuthStorage();
    navigate('/login');
  };

  const unreadCount = notifications.filter((n) => !n.read).length;
  const categories = ['All', 'Career', 'Education', 'Technology', 'Travel', 'Finance', 'Lifestyle'];

  // Filter & Search Logic
  const filteredAndSortedDecisions = decisions
    .map((item, originalIndex) => ({ ...item, originalIndex }))
    .filter((item) => {
      const matchesCategory = selectedCategory === 'All' || item.category === selectedCategory;
      const query = searchQuery.toLowerCase();
      const matchesSearch =
        String(item.title || '').toLowerCase().includes(query) ||
        String(item.description || '').toLowerCase().includes(query);
      return matchesCategory && matchesSearch;
    })
    .sort((a, b) => {
      if (sortBy === 'votes') {
        return b.totalVotes - a.totalVotes;
      }
      // Default: Newest first
      return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
    });

  return (
    <div className="app-page min-h-screen bg-[#0d0f12] text-gray-200 font-sans pb-16">
      {/* Toast Notification Container */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-[#1a1f29] border border-amber-400/50 text-white text-xs font-semibold px-4 py-3 rounded-xl shadow-2xl flex items-center gap-2 animate-bounce">
          <span className="text-amber-400 text-sm">✦</span>
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Top Header */}
      <header className="relative sticky top-0 z-50 border-b border-gray-800/80 bg-[#0d0f12]/90 px-3 backdrop-blur-md sm:px-6">
        <div className="flex min-h-16 items-center justify-between gap-2">
          <div className="flex items-center space-x-8">
            <div className="flex min-h-[44px] shrink-0 items-center space-x-2.5">
              <div className="w-7 h-7 rounded-lg bg-amber-400 flex items-center justify-center font-bold text-black text-sm shadow-md shadow-amber-400/20">
                ✓
              </div>
              <span className="text-lg font-bold tracking-tight text-white">DecisionHub</span>
            </div>

            <nav className="hidden items-center space-x-6 text-sm font-medium lg:flex">
              <button className="flex min-h-[44px] items-center space-x-2 text-white transition hover:text-amber-400">
                <span>⊞</span>
                <span>Dashboard</span>
              </button>
              <button onClick={() => navigate('/communities')} className="flex min-h-[44px] items-center space-x-2 text-gray-400 transition hover:text-white">
                <span>✓</span>
                <span>Decisions</span>
              </button>
              <button onClick={() => navigate('/communities')} className="flex min-h-[44px] items-center space-x-2 text-gray-400 transition hover:text-white">
                <span>👥</span>
                <span>Communities</span>
              </button>
              <Link
                to="/create-decision"
                className="flex min-h-[44px] items-center gap-1.5 rounded-lg bg-amber-400 px-3 text-xs font-bold text-gray-950 shadow-sm transition hover:bg-amber-300 active:scale-95"
              >
                <span className="text-sm font-extrabold">+</span>
                <span>Create Decision</span>
              </Link>
            </nav>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              aria-label={`Notifications, ${unreadCount} unread`}
              onClick={() => document.getElementById('notifications')?.scrollIntoView({ behavior: 'smooth' })}
              className="relative hidden min-h-[44px] min-w-[44px] items-center justify-center rounded-full p-2 transition hover:bg-gray-800 lg:inline-flex"
            >
              <span className="text-gray-300 text-lg">🔔</span>
              {unreadCount > 0 && (
                <span className="absolute right-1 top-1 flex h-4 w-4 items-center justify-center rounded-full bg-amber-400 text-[10px] font-extrabold text-black">
                  {unreadCount}
                </span>
              )}
            </button>

            <div className="hidden items-center space-x-2.5 border-l border-gray-800 pl-2 lg:flex">
              <div className="w-8 h-8 rounded-full bg-amber-400 text-black font-bold text-xs flex items-center justify-center">
                {userInitials}
              </div>
              <span className="hidden text-sm font-medium text-white lg:inline">{userName}</span>
              <button
                onClick={handleLogout}
                title="Logout"
                aria-label="Logout"
                className="min-h-[44px] min-w-[44px] rounded-lg text-gray-400 transition hover:text-red-400"
              >
                ⏻
              </button>
            </div>
            <ThemeToggle compact />
            <button
              type="button"
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
              onClick={() => setMobileMenuOpen((open) => !open)}
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-gray-700 text-gray-200 lg:hidden"
            >
              {mobileMenuOpen ? '✕' : '☰'}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <nav className="grid gap-2 border-t border-gray-800/80 py-3 lg:hidden">
            <button
              onClick={() => setMobileMenuOpen(false)}
              className="min-h-[44px] rounded-lg px-3 text-left text-sm font-medium text-gray-300 hover:bg-gray-800/60"
            >
              Dashboard
            </button>
            <button
              onClick={() => { navigate('/communities'); setMobileMenuOpen(false); }}
              className="min-h-[44px] rounded-lg px-3 text-left text-sm font-medium text-gray-300 hover:bg-gray-800/60"
            >
              Communities
            </button>
            <button
              onClick={() => {
                document.getElementById('notifications')?.scrollIntoView({ behavior: 'smooth' });
                setMobileMenuOpen(false);
              }}
              className="min-h-[44px] rounded-lg px-3 text-left text-sm font-medium text-gray-300 hover:bg-gray-800/60"
            >
              Notifications
            </button>
            <Link
              to="/create-decision"
              onClick={() => setMobileMenuOpen(false)}
              className="flex min-h-[44px] items-center rounded-lg bg-amber-400 px-3 text-sm font-bold text-black hover:bg-amber-300"
            >
              + Create Decision
            </Link>
            <div className="flex min-h-[44px] items-center justify-between border-t border-gray-800/80 px-3 pt-2">
              <span className="truncate text-sm text-gray-400">{userName}</span>
              <button onClick={handleLogout} className="min-h-[44px] min-w-[44px] text-sm text-gray-300 hover:text-red-400">
                Sign out
              </button>
            </div>
          </nav>
        )}
      </header>

      {/* Main Container */}
      <main className="mx-auto max-w-6xl px-4 py-8 space-y-10 sm:px-6">
        {decisionsError && (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-800/50 bg-red-950/40 p-3 text-sm text-red-400"
          >
            <span>{decisionsError}</span>
            <button
              type="button"
              onClick={() => setDecisionsReloadKey((key) => key + 1)}
              className="rounded-lg bg-red-900/60 px-3 py-1.5 text-xs font-bold text-red-100 transition hover:bg-red-800"
            >
              Retry
            </button>
          </div>
        )}
        {voteStatusWarning && (
          <div role="status" className="p-3 rounded-lg bg-amber-950/30 border border-amber-800/50 text-amber-300 text-sm">
            Some previous vote selections could not be loaded. You can still view results and decisions.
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
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <div className="relative w-full sm:w-auto">
                <input
                  type="text"
                  placeholder="Search decisions..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-[#13171e] border border-gray-800 rounded-xl px-3 py-1.5 pl-8 text-xs text-white focus:outline-none focus:border-amber-400 transition sm:w-56"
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
                className="w-full bg-[#13171e] border border-gray-800 rounded-xl px-3 py-1.5 text-xs text-gray-300 focus:outline-none focus:border-amber-400 transition sm:w-auto"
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

          {decisionsLoading ? (
            <div className="bg-[#13171e] border border-gray-800/80 rounded-2xl p-10 text-center text-sm text-gray-400">
              Loading decisions…
            </div>
          ) : filteredAndSortedDecisions.length === 0 ? (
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
                const totalVotes = item.totalVotes || 0;
                const isClosed = !isDecisionOpen(item);
                const statusIsClosed = item.status === 'CLOSED';
                const selectedIds = voteSelections[item.id] || [];
                const isSubmitting = Boolean(submittingVote[item.id]);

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
                          {canManageDecision(item) ? (
                            <button
                              onClick={() => handleCloseDecision(item.originalIndex)}
                              disabled={updatingDecisionId === item.id}
                              title={statusIsClosed ? 'Reopen Voting' : 'Close Poll'}
                              className={`text-[10px] font-bold px-2 py-0.5 rounded border transition disabled:opacity-50 ${
                                statusIsClosed
                                  ? 'bg-red-500/10 text-red-400 border-red-500/20'
                                  : 'bg-emerald-400/10 text-emerald-400 border-emerald-400/20 hover:border-amber-400'
                              }`}
                            >
                              {updatingDecisionId === item.id
                                ? 'Updating…'
                                : item.status || 'ACTIVE'}
                            </button>
                          ) : (
                            <span
                              className={`text-[10px] font-bold px-2 py-0.5 rounded border ${
                                statusIsClosed
                                  ? 'bg-red-500/10 text-red-400 border-red-500/20'
                                  : 'bg-emerald-400/10 text-emerald-400 border-emerald-400/20'
                              }`}
                            >
                              {item.status || 'ACTIVE'}
                            </span>
                          )}

                          {canDeleteDecision(item) && (
                            <button
                              type="button"
                              onClick={() => handleDeleteDecision(item.originalIndex)}
                              title="Delete Poll"
                              aria-label={`Delete poll ${item.title}`}
                              disabled={deletingDecisionId === item.id}
                              className="text-gray-500 hover:text-red-400 text-xs p-1 transition disabled:opacity-40 disabled:cursor-not-allowed"
                            >
                              {deletingDecisionId === item.id ? '…' : '🗑️'}
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Header */}
                      <Link
                        to={`/polls/${item.id}`}
                        className="block text-sm font-bold text-white mb-1.5 line-clamp-1 hover:text-amber-300"
                      >
                        {item.title}
                      </Link>
                      <p className="text-xs text-gray-400 mb-4 line-clamp-2 leading-relaxed">
                        {item.description || 'No description provided.'}
                      </p>

                      <div className="space-y-2 mb-4">
                        {item.options &&
                          item.options.map((opt) => {
                            const percentage = getVotePercentage(opt.voteCount, totalVotes);
                            const isChosen = item.userVoteOptionIds.includes(opt.id);
                            const isSelected = selectedIds.includes(opt.id);

                            return (
                              <button
                                key={opt.id}
                                type="button"
                                role={getChoiceType(item.choiceType) === 'MULTIPLE' ? 'checkbox' : 'radio'}
                                aria-checked={isChosen || isSelected}
                                onClick={() => handleVoteToggle(item.id, opt.id)}
                                disabled={Boolean(item.hasVoted) || isClosed || isSubmitting}
                                className={`w-full text-left relative overflow-hidden rounded-xl border p-2.5 text-xs transition ${
                                  isChosen || isSelected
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
                                  <span className={`font-medium truncate ${isChosen || isSelected ? 'text-amber-400 font-bold' : 'text-gray-300'}`}>
                                    {isChosen || isSelected ? `✓ ${opt.optionText}` : opt.optionText}
                                  </span>
                                  <span className="text-[11px] font-bold text-gray-400 ml-2">
                                    {opt.voteCount} · {percentage}%
                                  </span>
                                </div>
                              </button>
                            );
                          })}
                      </div>
                      <button
                        type="button"
                        onClick={() => handleVote(item.id)}
                        disabled={Boolean(item.hasVoted) || isClosed || isSubmitting || selectedIds.length === 0}
                        className="w-full rounded-lg bg-amber-400 px-3 py-2 text-xs font-bold text-black transition hover:bg-amber-300 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        {isSubmitting
                          ? 'Submitting…'
                          : item.hasVoted
                            ? 'Vote submitted'
                            : isClosed
                              ? 'Voting closed'
                              : 'Submit vote'}
                      </button>
                      {voteErrors[item.id] && (
                        <p role="alert" className="mt-2 text-[11px] font-medium text-red-400">
                          {voteErrors[item.id]}
                        </p>
                      )}
                    </div>

                    {/* Footer */}
                    <div className="pt-3 border-t border-gray-800/60 flex items-center justify-between text-[11px] text-gray-500">
                      <span>{totalVotes} total votes</span>
                      <span className="text-gray-400 font-medium">
                        {isClosed ? 'Voting Closed' : item.hasVoted ? 'Voted' : 'Select options'}
                      </span>
                    </div>
                    <button
                      type="button"
                      aria-expanded={openDiscussionId === item.id}
                      onClick={() => setOpenDiscussionId(
                        (currentId) => currentId === item.id ? null : item.id
                      )}
                      className="mt-3 min-h-[36px] rounded-lg border border-gray-700 px-3 text-xs font-semibold text-gray-300 transition hover:border-amber-400/60 hover:text-amber-300"
                    >
                      {openDiscussionId === item.id ? 'Hide discussion' : '💬 Discussion'}
                    </button>
                    {openDiscussionId === item.id && (
                      <div className="mt-4">
                        <DiscussionSection
                          key={item.id}
                          decisionId={item.id}
                          flagged={Boolean(item.flagged)}
                          onDecisionFlagged={() => setDecisions((current) =>
                            current.map((decision) =>
                              decision.id === item.id
                                ? { ...decision, flagged: true }
                                : decision
                            )
                          )}
                        />
                      </div>
                    )}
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
            <span className="text-xs text-gray-500">
              {decisions.filter(isDecisionOpen).length} available
            </span>
          </div>
          {decisionsLoading ? (
            <div className="px-6 py-5 text-sm text-gray-500">Loading polls…</div>
          ) : decisions.filter(isDecisionOpen).length === 0 ? (
            <div className="px-6 py-5 text-sm text-gray-500">No polls available.</div>
          ) : (
            <div className="divide-y divide-gray-800/50">
              {decisions.filter(isDecisionOpen).map((poll) => (
                <Link
                  key={poll.id}
                  to={`/polls/${poll.id}`}
                  className="flex items-center justify-between px-6 py-4 hover:bg-gray-800/20 transition group"
                >
                  <div>
                    <div className="text-[10px] uppercase tracking-wider font-bold text-amber-400">
                      {getChoiceType(poll.choiceType) === 'MULTIPLE' ? 'Multiple choice' : 'Single choice'}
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
          )}
        </section>

        {/* Section 2: Notifications */}
        <div id="notifications">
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
