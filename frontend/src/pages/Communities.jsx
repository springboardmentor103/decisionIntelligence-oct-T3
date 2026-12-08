import { useState, useEffect, useCallback, useRef } from 'react';
import Navbar from '../components/Navbar';
import CommunityCard from '../components/CommunityCard';
import DecisionCard from '../components/DecisionCard';
import ResultModal from '../components/ResultModal';
import {
  fetchCommunities,
  fetchCategories,
  fetchPublicDecisions,
  castVote,
} from '../services/api';
import { getApiErrorMessage, isUnauthorizedError, toSafeArray } from '../utils/errors';

const DEFAULT_CATEGORIES = [
  'All',
  'Technology',
  'Career',
  'Education',
  'Travel',
  'Finance',
  'Lifestyle',
];

const normalizeCategories = (value) => {
  const seen = new Set(['all']);
  const categories = ['All'];

  toSafeArray(value).forEach((item) => {
    const label = typeof item === 'string' ? item.trim() : '';
    if (!label) return;
    const key = label.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    categories.push(label);
  });

  return categories.length > 1 ? categories : DEFAULT_CATEGORIES;
};

const Communities = () => {
  const [categories, setCategories] = useState(DEFAULT_CATEGORIES);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState('communities'); // 'communities' | 'decisions'

  const [communities, setCommunities] = useState([]);
  const [decisions, setDecisions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [votingDecisionIds, setVotingDecisionIds] = useState({});

  // Result modal state
  const [selectedDecisionId, setSelectedDecisionId] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const mountedRef = useRef(true);
  const requestIdRef = useRef(0);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      requestIdRef.current += 1;
    };
  }, []);

  // Load categories once. A failure simply keeps the standard category list.
  useEffect(() => {
    let active = true;

    (async () => {
      try {
        const response = await fetchCategories();
        if (active) setCategories(normalizeCategories(response?.data));
      } catch {
        if (active) setCategories(DEFAULT_CATEGORIES);
      }
    })();

    return () => {
      active = false;
    };
  }, []);

  const loadData = useCallback(async () => {
    const requestId = requestIdRef.current + 1;
    requestIdRef.current = requestId;

    setLoading(true);
    setError(null);

    try {
      const [commRes, decRes] = await Promise.all([
        fetchCommunities(selectedCategory, searchQuery.trim()),
        fetchPublicDecisions(selectedCategory, searchQuery.trim()),
      ]);

      if (!mountedRef.current || requestId !== requestIdRef.current) return;

      setCommunities(toSafeArray(commRes?.data));
      setDecisions(toSafeArray(decRes?.data));
    } catch (err) {
      if (!mountedRef.current || requestId !== requestIdRef.current) return;
      if (isUnauthorizedError(err)) return;

      setError(
        getApiErrorMessage(
          err,
          'Unable to load community content. Please try again.'
        )
      );
    } finally {
      if (mountedRef.current && requestId === requestIdRef.current) {
        setLoading(false);
      }
    }
  }, [selectedCategory, searchQuery]);

  // Debounce so typing in the search box does not fire a request per keystroke.
  useEffect(() => {
    const timer = window.setTimeout(loadData, 200);
    return () => window.clearTimeout(timer);
  }, [loadData]);

  const handleClearSearch = () => {
    setSearchQuery('');
    setSelectedCategory('All');
  };

  const handleOpenResults = (decisionId) => {
    setSelectedDecisionId(decisionId);
    setIsModalOpen(true);
  };

  const handleCloseResults = () => {
    setIsModalOpen(false);
    setSelectedDecisionId(null);
  };

  const handleQuickVote = async (decisionId, optionId) => {
    if (votingDecisionIds[decisionId]) return;

    setVotingDecisionIds((current) => ({ ...current, [decisionId]: true }));
    setError(null);

    try {
      await castVote(decisionId, [optionId]);
      await loadData();
      handleOpenResults(decisionId);
    } catch (err) {
      if (!isUnauthorizedError(err)) {
        setError(getApiErrorMessage(err, 'Unable to record your vote.'));
      }
      // Still open the results modal so the user can see the current tally.
      handleOpenResults(decisionId);
    } finally {
      if (mountedRef.current) {
        setVotingDecisionIds((current) => ({
          ...current,
          [decisionId]: false,
        }));
      }
    }
  };

  const hasLoadedContent = communities.length > 0 || decisions.length > 0;

  return (
    <div className="app-page min-h-screen bg-[#0d0f12] text-gray-200 font-sans selection:bg-amber-400 selection:text-black">
      {/* Shared Navigation Header */}
      <Navbar />

      {/* Main Page Container */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* Page Header Banner */}
        <div className="bg-gradient-to-r from-[#13171e] via-[#171c26] to-[#13171e] border border-gray-800/80 rounded-3xl p-6 sm:p-8 shadow-2xl relative overflow-hidden">
          {/* Subtle decorative glow */}
          <div className="absolute top-0 right-0 -mt-10 -mr-10 w-64 h-64 bg-amber-400/5 rounded-full blur-3xl pointer-events-none" />

          <div className="max-w-3xl space-y-3 relative z-10">
            <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-amber-400/10 border border-amber-400/20 text-amber-400 text-xs font-semibold">
              <span>🌟</span>
              <span>Collaborative Decision Platform</span>
            </div>
            <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-white">
              Explore Communities
            </h1>
            <p className="text-sm sm:text-base text-gray-400 leading-relaxed">
              Discover active communities, explore public decisions, and track real-time voting results computed directly from actual database records.
            </p>
          </div>

          {/* Search Box */}
          <div className="mt-6 max-w-2xl relative">
            <div className="relative flex items-center">
              <span className="absolute left-4 text-gray-400 text-sm">🔍</span>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search communities, topics, tags, or decisions..."
                aria-label="Search communities and decisions"
                className="w-full bg-[#0d0f12]/90 border border-gray-700/80 rounded-xl pl-11 pr-24 py-3 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-amber-400 focus:ring-1 focus:ring-amber-400 transition"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 px-2.5 py-1 text-xs text-gray-400 hover:text-white bg-gray-800 rounded-md transition"
                >
                  Clear
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Non-blocking error banner when previously loaded content is visible. */}
        {error && hasLoadedContent && (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-800/50 bg-red-950/30 px-4 py-3 text-sm text-red-300"
          >
            <span>{error}</span>
            <button
              type="button"
              onClick={loadData}
              className="rounded-lg bg-red-900/60 px-3 py-1.5 text-xs font-bold text-red-100 transition hover:bg-red-800"
            >
              Retry
            </button>
          </div>
        )}

        {/* Category Navigation Bar (Mohan Integration Point) */}
        <div className="space-y-3">
          <div className="flex items-center justify-between text-xs text-gray-400">
            <span className="font-bold uppercase tracking-wider text-[11px] text-gray-500">
              Filter by Category
            </span>
            {(selectedCategory !== 'All' || searchQuery) && (
              <button
                type="button"
                onClick={handleClearSearch}
                className="text-amber-400 hover:text-amber-300 font-medium transition flex items-center space-x-1"
              >
                <span>↺</span>
                <span>Reset Filters</span>
              </button>
            )}
          </div>

          <div className="flex items-center space-x-2 overflow-x-auto pb-2 scrollbar-none">
            {categories.map((cat) => {
              const isSelected = selectedCategory.toLowerCase() === cat.toLowerCase();
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all duration-150 ${
                    isSelected
                      ? 'bg-amber-400 text-black shadow-md shadow-amber-400/20 font-bold scale-[1.02]'
                      : 'bg-[#13171e] text-gray-400 hover:text-white hover:bg-gray-800 border border-gray-800/80'
                  }`}
                >
                  {cat === 'All' ? '⚡ All Categories' : cat}
                </button>
              );
            })}
          </div>
        </div>

        {/* Tab Selector: Communities vs Public Decisions */}
        <div className="flex flex-wrap items-center gap-2 border-b border-gray-800/80 pb-3">
          <button
            type="button"
            onClick={() => setActiveTab('communities')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition flex items-center space-x-2 ${
              activeTab === 'communities'
                ? 'bg-gray-800 text-white border border-gray-700'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            <span>👥</span>
            <span>Communities</span>
            <span className="bg-amber-400 text-black text-[10px] font-extrabold px-1.5 py-0.2 rounded-full">
              {communities.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('decisions')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition flex items-center space-x-2 ${
              activeTab === 'decisions'
                ? 'bg-gray-800 text-white border border-gray-700'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            <span>📊</span>
            <span>Public Decisions</span>
            <span className="bg-amber-400 text-black text-[10px] font-extrabold px-1.5 py-0.2 rounded-full">
              {decisions.length}
            </span>
          </button>
        </div>

        {/* Content Section */}
        {loading && !hasLoadedContent ? (
          /* Loading Skeletons */
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map((idx) => (
              <div
                key={idx}
                className="bg-[#13171e] border border-gray-800 rounded-2xl p-6 space-y-4 animate-pulse"
              >
                <div className="flex justify-between items-center">
                  <div className="h-5 w-24 bg-gray-800 rounded-full" />
                  <div className="h-4 w-12 bg-gray-800 rounded" />
                </div>
                <div className="h-5 w-3/4 bg-gray-800 rounded" />
                <div className="space-y-2">
                  <div className="h-3 w-full bg-gray-800/60 rounded" />
                  <div className="h-3 w-5/6 bg-gray-800/60 rounded" />
                </div>
                <div className="h-8 w-full bg-gray-800/40 rounded-lg pt-4" />
              </div>
            ))}
          </div>
        ) : error && !hasLoadedContent ? (
          /* Error State */
          <div
            role="alert"
            className="bg-[#13171e] border border-red-900/50 rounded-2xl p-12 text-center space-y-4 max-w-lg mx-auto"
          >
            <div className="text-4xl">⚠️</div>
            <h3 className="text-base font-bold text-white">Failed to load content</h3>
            <p className="text-xs text-gray-400">{error}</p>
            <button
              type="button"
              onClick={loadData}
              className="px-4 py-2 bg-amber-400 text-black font-bold text-xs rounded-lg hover:bg-amber-300 transition"
            >
              Retry Connection
            </button>
          </div>
        ) : activeTab === 'communities' ? (
          /* Communities Tab */
          communities.length === 0 ? (
            /* Empty State */
            <div className="bg-[#13171e] border border-gray-800/80 rounded-2xl p-12 text-center space-y-4 max-w-md mx-auto">
              <div className="text-4xl">🔍</div>
              <h3 className="text-base font-bold text-white">No communities found</h3>
              <p className="text-xs text-gray-400">
                No communities match "{searchQuery}" in category "{selectedCategory}".
              </p>
              <button
                type="button"
                onClick={handleClearSearch}
                className="px-4 py-2 bg-gray-800 hover:bg-gray-700 text-amber-400 font-bold text-xs rounded-lg transition"
              >
                Clear Search & Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {communities.map((community) => (
                <CommunityCard
                  key={community.id}
                  community={community}
                  onSelectCommunity={() => {
                    setSelectedCategory(community.category || 'All');
                    setActiveTab('decisions');
                  }}
                />
              ))}
            </div>
          )
        ) : (
          /* Decisions Tab */
          decisions.length === 0 ? (
            /* Empty State */
            <div className="bg-[#13171e] border border-gray-800/80 rounded-2xl p-12 text-center space-y-4 max-w-md mx-auto">
              <div className="text-4xl">📊</div>
              <h3 className="text-base font-bold text-white">No decisions found</h3>
              <p className="text-xs text-gray-400">
                No active decisions match your search criteria.
              </p>
              <button
                type="button"
                onClick={handleClearSearch}
                className="px-4 py-2 bg-gray-800 hover:bg-gray-700 text-amber-400 font-bold text-xs rounded-lg transition"
              >
                Clear Search & Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {decisions.map((decision) => (
                <DecisionCard
                  key={decision.id}
                  decision={decision}
                  onViewResults={handleOpenResults}
                  onVoteOption={handleQuickVote}
                  voting={Boolean(votingDecisionIds[decision.id])}
                />
              ))}
            </div>
          )
        )}
      </main>

      {/* Real-time Voting Results Modal */}
      <ResultModal
        decisionId={selectedDecisionId}
        isOpen={isModalOpen}
        onClose={handleCloseResults}
        onVoteSuccess={() => loadData()}
      />
    </div>
  );
};

export default Communities;
