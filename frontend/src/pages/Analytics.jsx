import { useState, useEffect, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import { fetchAnalyticsOverview, fetchDecisionAnalytics } from '../services/api';
import { getApiErrorMessage, isUnauthorizedError, toSafeArray } from '../utils/errors';

// Analytics renders only real backend values. When a request fails the UI shows
// an explicit retry banner instead of fabricating sample data.
const EMPTY_OVERVIEW = {
  totalDecisions: 0,
  totalVotes: 0,
  totalUsers: 0,
  participationRate: 0,
  averageConsensusScore: 0,
  voteVelocity: [],
  categoryBreakdown: [],
  topDecisions: [],
};

const toSafeNumber = (value, fallback = 0) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};


const CATEGORY_COLORS = {
  Technology: { bg: 'bg-blue-500/10', text: 'text-blue-400', border: 'border-blue-500/30', bar: 'bg-blue-500' },
  Career: { bg: 'bg-amber-500/10', text: 'text-amber-400', border: 'border-amber-500/30', bar: 'bg-amber-500' },
  Education: { bg: 'bg-emerald-500/10', text: 'text-emerald-400', border: 'border-emerald-500/30', bar: 'bg-emerald-500' },
  Travel: { bg: 'bg-purple-500/10', text: 'text-purple-400', border: 'border-purple-500/30', bar: 'bg-purple-500' },
  Finance: { bg: 'bg-teal-500/10', text: 'text-teal-400', border: 'border-teal-500/30', bar: 'bg-teal-500' },
  Lifestyle: { bg: 'bg-rose-500/10', text: 'text-rose-400', border: 'border-rose-500/30', bar: 'bg-rose-500' },
  Default: { bg: 'bg-gray-500/10', text: 'text-gray-400', border: 'border-gray-500/30', bar: 'bg-gray-500' },
};

const getCategoryStyle = (cat) => CATEGORY_COLORS[cat] || CATEGORY_COLORS.Default;

const getConsensusColor = (score) => {
  if (score >= 75) return { text: 'text-emerald-400', bg: 'bg-emerald-500/15', border: 'border-emerald-500/40', bar: 'bg-emerald-400' };
  if (score >= 50) return { text: 'text-amber-400', bg: 'bg-amber-500/15', border: 'border-amber-500/40', bar: 'bg-amber-400' };
  if (score >= 25) return { text: 'text-sky-400', bg: 'bg-sky-500/15', border: 'border-sky-500/40', bar: 'bg-sky-400' };
  return { text: 'text-rose-400', bg: 'bg-rose-500/15', border: 'border-rose-500/40', bar: 'bg-rose-400' };
};

const Analytics = () => {
  const navigate = useNavigate();
  const [overview, setOverview] = useState(EMPTY_OVERVIEW);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorNotice, setErrorNotice] = useState(null);

  // Filters for Top Decisions Leaderboard
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCatFilter, setSelectedCatFilter] = useState('All');

  // Drill-down Modal State
  const [selectedDecisionDetail, setSelectedDecisionDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState('');
  const [detailDecisionId, setDetailDecisionId] = useState(null);

  const mountedRef = useRef(true);
  const overviewRequestRef = useRef(0);
  const detailRequestRef = useRef(0);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      overviewRequestRef.current += 1;
      detailRequestRef.current += 1;
    };
  }, []);

  const applyOverview = (data) => {
    setOverview({
      ...EMPTY_OVERVIEW,
      ...(data && typeof data === 'object' ? data : {}),
      voteVelocity: toSafeArray(data?.voteVelocity),
      categoryBreakdown: toSafeArray(data?.categoryBreakdown),
      topDecisions: toSafeArray(data?.topDecisions),
    });
  };

  useEffect(() => {
    const requestId = overviewRequestRef.current + 1;
    overviewRequestRef.current = requestId;

    const fetchInitialAnalytics = async () => {
      try {
        const res = await fetchAnalyticsOverview();
        if (mountedRef.current && requestId === overviewRequestRef.current) {
          applyOverview(res?.data);
          setErrorNotice(null);
        }
      } catch (err) {
        if (!mountedRef.current || requestId !== overviewRequestRef.current) return;
        if (isUnauthorizedError(err)) return;
        setErrorNotice(
          getApiErrorMessage(
            err,
            'Unable to load live analytics. Please retry.'
          )
        );
      } finally {
        if (mountedRef.current && requestId === overviewRequestRef.current) {
          setLoading(false);
        }
      }
    };

    fetchInitialAnalytics();
  }, []);

  const handleRefresh = async () => {
    if (refreshing) return;

    const requestId = overviewRequestRef.current + 1;
    overviewRequestRef.current = requestId;

    setRefreshing(true);
    setErrorNotice(null);

    try {
      const res = await fetchAnalyticsOverview();
      if (mountedRef.current && requestId === overviewRequestRef.current) {
        applyOverview(res?.data);
      }
    } catch (err) {
      if (!mountedRef.current || requestId !== overviewRequestRef.current) return;
      if (isUnauthorizedError(err)) return;
      setErrorNotice(
        getApiErrorMessage(err, 'Unable to refresh analytics. Please retry.')
      );
    } finally {
      if (mountedRef.current && requestId === overviewRequestRef.current) {
        setRefreshing(false);
      }
    }
  };

  const handleOpenDetail = async (decisionId) => {
    const requestId = detailRequestRef.current + 1;
    detailRequestRef.current = requestId;

    setDetailDecisionId(decisionId);
    setSelectedDecisionDetail(null);
    setDetailError('');
    setDetailLoading(true);

    try {
      const res = await fetchDecisionAnalytics(decisionId);
      if (!mountedRef.current || requestId !== detailRequestRef.current) return;
      setSelectedDecisionDetail(
        res?.data && typeof res.data === 'object' ? res.data : null
      );
    } catch (err) {
      if (!mountedRef.current || requestId !== detailRequestRef.current) return;
      if (isUnauthorizedError(err)) return;
      setDetailError(
        getApiErrorMessage(
          err,
          'Unable to load analytics for this decision. Please retry.'
        )
      );
    } finally {
      if (mountedRef.current && requestId === detailRequestRef.current) {
        setDetailLoading(false);
      }
    }
  };

  const handleCloseDetail = () => {
    detailRequestRef.current += 1;
    setSelectedDecisionDetail(null);
    setDetailError('');
    setDetailLoading(false);
    setDetailDecisionId(null);
  };

  // Filtered decisions list
  const filteredDecisions = useMemo(() => {
    let list = toSafeArray(overview.topDecisions);
    if (selectedCatFilter !== 'All') {
      list = list.filter((d) => String(d?.category || '').toLowerCase() === selectedCatFilter.toLowerCase());
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(
        (d) =>
          String(d?.title || '').toLowerCase().includes(q) ||
          String(d?.category || '').toLowerCase().includes(q)
      );
    }
    return list;
  }, [overview.topDecisions, selectedCatFilter, searchQuery]);

  // Vote Velocity calculations for SVG chart
  const velocityData = useMemo(() => toSafeArray(overview.voteVelocity), [overview.voteVelocity]);
  const maxVelocity = useMemo(() => {
    return Math.max(...velocityData.map((v) => toSafeNumber(v.voteCount)), 10);
  }, [velocityData]);

  const averageConsensusScore = toSafeNumber(overview.averageConsensusScore);

  return (
    <div className="min-h-screen bg-[#0a0c0f] text-gray-100 flex flex-col font-sans transition-colors duration-200">
      <Navbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* Header Section */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-gray-800 pb-6">
          <div>
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-400 text-black font-extrabold text-xl shadow-lg shadow-amber-400/20">
                📊
              </span>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
                    Decision Intelligence & Analytics
                  </h1>
                  {loading && (
                    <span className="text-xs text-amber-400 animate-pulse font-mono">
                      (Syncing live data...)
                    </span>
                  )}
                </div>
                <p className="text-xs sm:text-sm text-gray-400 mt-0.5">
                  Real-time consensus scoring, voting velocity momentum, and community category breakdown
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={handleRefresh}
              disabled={refreshing}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-gray-900 border border-gray-700 hover:border-gray-600 text-sm font-medium text-gray-200 hover:text-white transition disabled:opacity-50"
              title="Refresh live metrics"
            >
              <span className={refreshing ? 'animate-spin' : ''}>↻</span>
              <span>{refreshing ? 'Refreshing...' : 'Refresh Metrics'}</span>
            </button>

            <button
              onClick={() => navigate('/create-decision')}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-amber-400 hover:bg-amber-300 text-black font-semibold text-sm transition shadow-md shadow-amber-400/20"
            >
              <span>+</span>
              <span>New Decision</span>
            </button>
          </div>
        </div>

        {errorNotice && (
          <div
            role="alert"
            className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs sm:text-sm text-amber-300 flex flex-wrap items-center justify-between gap-2"
          >
            <div className="flex items-center gap-2">
              <span>⚠️</span>
              <span>{errorNotice}</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleRefresh}
                disabled={refreshing}
                className="rounded-md border border-amber-500/40 px-2.5 py-1 text-[11px] font-bold text-amber-200 transition hover:bg-amber-500/20 disabled:opacity-50"
              >
                {refreshing ? 'Retrying…' : 'Retry'}
              </button>
              <button
                type="button"
                onClick={() => setErrorNotice(null)}
                aria-label="Dismiss analytics error"
                className="text-amber-300 hover:text-white"
              >
                ✕
              </button>
            </div>
          </div>
        )}

        {/* Metric Summary Cards */}
        <section aria-label="Key Platform Metrics" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          {/* Card 1: Total Decisions */}
          <div className="bg-[#12151b] border border-gray-800 rounded-xl p-5 hover:border-gray-700 transition shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs uppercase tracking-wider font-semibold text-gray-400">Total Decisions</span>
              <span className="p-2 rounded-lg bg-amber-400/10 text-amber-400 text-sm">🗳️</span>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-3xl font-extrabold text-white">
                {toSafeNumber(overview.totalDecisions).toLocaleString()}
              </span>
              <span className="text-xs text-gray-400">active & archived</span>
            </div>
            <div className="mt-3 flex items-center gap-1.5 text-xs text-emerald-400 font-medium">
              <span>↑ Active Polls</span>
              <span className="text-gray-500">•</span>
              <span className="text-gray-400">Platform-wide</span>
            </div>
          </div>

          {/* Card 2: Total Votes */}
          <div className="bg-[#12151b] border border-gray-800 rounded-xl p-5 hover:border-gray-700 transition shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs uppercase tracking-wider font-semibold text-gray-400">Total Votes Cast</span>
              <span className="p-2 rounded-lg bg-blue-400/10 text-blue-400 text-sm">⚡</span>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-3xl font-extrabold text-white">
                {toSafeNumber(overview.totalVotes).toLocaleString()}
              </span>
              <span className="text-xs text-gray-400">submissions</span>
            </div>
            <div className="mt-3 flex items-center gap-1.5 text-xs text-blue-400 font-medium">
              <span>Dynamic voter activity</span>
            </div>
          </div>

          {/* Card 3: Participation Rate */}
          <div className="bg-[#12151b] border border-gray-800 rounded-xl p-5 hover:border-gray-700 transition shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs uppercase tracking-wider font-semibold text-gray-400">Participation Rate</span>
              <span className="p-2 rounded-lg bg-emerald-400/10 text-emerald-400 text-sm">👥</span>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-3xl font-extrabold text-emerald-400">
                {toSafeNumber(overview.participationRate)}%
              </span>
              <span className="text-xs text-gray-400">of {toSafeNumber(overview.totalUsers)} users</span>
            </div>
            <div className="mt-3 w-full bg-gray-800 rounded-full h-1.5 overflow-hidden">
              <div
                className="bg-emerald-400 h-full rounded-full transition-all duration-500"
                style={{ width: `${Math.min(100, toSafeNumber(overview.participationRate))}%` }}
              />
            </div>
          </div>

          {/* Card 4: Avg Consensus Score */}
          <div className="bg-[#12151b] border border-gray-800 rounded-xl p-5 hover:border-gray-700 transition shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs uppercase tracking-wider font-semibold text-gray-400">Avg. Consensus</span>
              <span className="p-2 rounded-lg bg-purple-400/10 text-purple-400 text-sm">🎯</span>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-3xl font-extrabold text-amber-400">
                {averageConsensusScore}%
              </span>
              <span className="text-xs text-gray-400">agreement index</span>
            </div>
            <div className="mt-3 flex items-center gap-2">
              <span className={`inline-flex px-2 py-0.5 rounded text-[11px] font-semibold border ${getConsensusColor(averageConsensusScore).bg} ${getConsensusColor(averageConsensusScore).text} ${getConsensusColor(averageConsensusScore).border}`}>
                {averageConsensusScore >= 75 ? 'Strong Alignment' : averageConsensusScore >= 50 ? 'Moderate Consensus' : 'Diverse Opinions'}
              </span>
            </div>
          </div>
        </section>

        {/* Visual Charts: Dual Column Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Chart 1: Vote Velocity Timeline */}
          <section className="bg-[#12151b] border border-gray-800 rounded-xl p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-lg font-bold text-white flex items-center gap-2">
                    <span>📈</span> Vote Velocity (7-Day Momentum)
                  </h2>
                  <p className="text-xs text-gray-400 mt-0.5">
                    Daily aggregate voting activity across all active decisions
                  </p>
                </div>
                <span className="text-xs bg-gray-800 px-2.5 py-1 rounded-md text-gray-300 font-mono">
                  Peak: {maxVelocity} votes
                </span>
              </div>

              {/* Responsive SVG Area & Bar Chart */}
              <div className="mt-6 h-56 w-full flex flex-col justify-end">
                <div className="flex-1 flex items-end justify-between gap-2 pt-4 px-2 border-b border-gray-800">
                  {velocityData.map((item, idx) => {
                    const heightPercent = maxVelocity > 0 ? (toSafeNumber(item.voteCount) / maxVelocity) * 100 : 0;
                    return (
                      <div key={item.date || idx} className="flex-1 flex flex-col items-center h-full justify-end group relative">
                        {/* Hover Tooltip */}
                        <div className="absolute -top-9 opacity-0 group-hover:opacity-100 transition-opacity bg-gray-900 border border-gray-700 text-xs px-2 py-1 rounded shadow-lg whitespace-nowrap z-10 pointer-events-none">
                          <span className="font-semibold text-amber-400">{toSafeNumber(item.voteCount)}</span> votes ({item.date})
                        </div>
                        {/* Bar */}
                        <div
                          style={{ height: `${Math.max(6, heightPercent)}%` }}
                          className="w-full max-w-[36px] bg-gradient-to-t from-amber-500/30 to-amber-400 rounded-t-md group-hover:from-amber-400 group-hover:to-amber-300 transition-all duration-300"
                        />
                      </div>
                    );
                  })}
                </div>
                {/* X-Axis Dates */}
                <div className="flex justify-between text-[11px] text-gray-500 font-mono px-2 pt-2">
                  {velocityData.map((item, idx) => (
                    <span key={item.date || idx} className="truncate max-w-[42px] text-center">
                      {item.date ? item.date.slice(5) : `D${idx + 1}`}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-gray-800/80 flex items-center justify-between text-xs text-gray-400">
              <span>Velocity Formula: Sum of votes cast per 24 hours</span>
              <span className="text-emerald-400 font-medium">● Active Tracking</span>
            </div>
          </section>

          {/* Chart 2: Category Engagement Distribution */}
          <section className="bg-[#12151b] border border-gray-800 rounded-xl p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-lg font-bold text-white flex items-center gap-2">
                    <span>🏷️</span> Category Engagement Breakdown
                  </h2>
                  <p className="text-xs text-gray-400 mt-0.5">
                    Distribution across 6 standard categories: Technology, Career, Education, Travel, Finance, Lifestyle
                  </p>
                </div>
              </div>

              {/* Category Stacked Breakdown List */}
              <div className="space-y-3.5 mt-4">
                {toSafeArray(overview.categoryBreakdown).map((cat) => {
                  const style = getCategoryStyle(cat.category);
                  return (
                    <div key={cat.category} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <div className="flex items-center gap-2">
                          <span className={`px-2 py-0.5 rounded text-[11px] font-semibold ${style.bg} ${style.text} border ${style.border}`}>
                            {cat.category}
                          </span>
                          <span className="text-gray-400">{cat.decisionCount} decisions</span>
                        </div>
                        <div className="flex items-center gap-2 font-mono">
                          <span className="text-white font-medium">{toSafeNumber(cat.voteCount)} votes</span>
                          <span className="text-gray-400">({toSafeNumber(cat.percentage)}%)</span>
                        </div>
                      </div>
                      <div className="w-full bg-gray-800/80 rounded-full h-2 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${style.bar} transition-all duration-500`}
                          style={{ width: `${Math.min(100, toSafeNumber(cat.percentage))}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-gray-800/80 flex items-center justify-between text-xs text-gray-400">
              <span>Category Share: (Category Votes / Total Votes) × 100</span>
              <span className="text-blue-400 font-medium">Standard 6 Categories</span>
            </div>
          </section>
        </div>

        {/* Top Active Decisions & Consensus Leaderboard */}
        <section className="bg-[#12151b] border border-gray-800 rounded-xl p-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold text-white flex items-center gap-2">
                <span>🏆</span> Top Active Decisions & Consensus Index
              </h2>
              <p className="text-xs sm:text-sm text-gray-400 mt-0.5">
                Leaderboard ranked by participation volume and normalized agreement consensus score
              </p>
            </div>

            {/* Filter and Search Bar */}
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                placeholder="Search decision title..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="px-3 py-1.5 rounded-lg bg-gray-900 border border-gray-700 text-xs sm:text-sm text-white focus:outline-none focus:border-amber-400 w-44 sm:w-56"
              />
              <select
                value={selectedCatFilter}
                onChange={(e) => setSelectedCatFilter(e.target.value)}
                className="px-3 py-1.5 rounded-lg bg-gray-900 border border-gray-700 text-xs sm:text-sm text-white focus:outline-none focus:border-amber-400"
              >
                <option value="All">All Categories</option>
                <option value="Technology">Technology</option>
                <option value="Career">Career</option>
                <option value="Education">Education</option>
                <option value="Travel">Travel</option>
                <option value="Finance">Finance</option>
                <option value="Lifestyle">Lifestyle</option>
              </select>
            </div>
          </div>

          {/* Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-gray-300">
              <thead className="border-b border-gray-800 text-xs uppercase font-semibold text-gray-400 bg-gray-900/40">
                <tr>
                  <th className="px-4 py-3">#</th>
                  <th className="px-4 py-3">Decision Topic</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Total Votes</th>
                  <th className="px-4 py-3">Consensus Score</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-800/60">
                {filteredDecisions.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="px-4 py-8 text-center text-gray-400 text-sm">
                      No matching decisions found for current filters.
                    </td>
                  </tr>
                ) : (
                  filteredDecisions.map((dec, idx) => {
                    const catStyle = getCategoryStyle(dec.category);
                    const conColor = getConsensusColor(dec.consensusScore ?? 0);
                    return (
                      <tr key={dec.id} className="hover:bg-gray-800/30 transition">
                        <td className="px-4 py-3.5 font-mono text-xs text-gray-500">#{idx + 1}</td>
                        <td className="px-4 py-3.5 font-medium text-white max-w-xs sm:max-w-md truncate">
                          {dec.title}
                        </td>
                        <td className="px-4 py-3.5">
                          <span className={`inline-flex px-2 py-0.5 rounded text-[11px] font-semibold ${catStyle.bg} ${catStyle.text} border ${catStyle.border}`}>
                            {dec.category || 'General'}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 font-mono font-bold text-amber-400">
                          {toSafeNumber(dec.totalVotes)}
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="flex flex-col gap-1 min-w-[130px]">
                            <div className="flex items-center justify-between text-xs">
                              <span className={`font-semibold ${conColor.text}`}>
                                {dec.consensusScore ?? 0}%
                              </span>
                              <span className="text-[10px] text-gray-400">
                                {dec.consensusRating || 'Calculated'}
                              </span>
                            </div>
                            <div className="w-full bg-gray-800 rounded-full h-1.5 overflow-hidden">
                              <div
                                className={`h-full rounded-full ${conColor.bar}`}
                                style={{ width: `${Math.min(100, dec.consensusScore ?? 0)}%` }}
                              />
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3.5">
                          <span className="inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                            {dec.status || 'ACTIVE'}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 text-right space-x-2">
                          <button
                            onClick={() => handleOpenDetail(dec.id)}
                            className="inline-flex items-center px-2.5 py-1 rounded bg-gray-800 hover:bg-gray-700 text-xs font-semibold text-gray-200 transition"
                          >
                            Inspect 🔍
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* Drill-down Analytics Modal */}
        {(selectedDecisionDetail || detailLoading || detailError) && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
            <div className="bg-[#12151b] border border-gray-700 rounded-2xl max-w-2xl w-full p-6 space-y-6 shadow-2xl relative max-h-[90vh] overflow-y-auto">
              <button
                type="button"
                onClick={handleCloseDetail}
                className="absolute top-4 right-4 text-gray-400 hover:text-white text-xl p-1"
                aria-label="Close modal"
              >
                ✕
              </button>

              {detailLoading ? (
                <div className="py-16 flex flex-col items-center justify-center space-y-3">
                  <div className="w-8 h-8 border-2 border-amber-400 border-t-transparent rounded-full animate-spin" />
                  <span className="text-sm text-gray-400">Loading drill-down analytics...</span>
                </div>
              ) : detailError ? (
                <div role="alert" className="py-12 text-center space-y-4">
                  <div className="text-3xl">⚠️</div>
                  <p className="text-sm text-red-400">{detailError}</p>
                  <div className="flex items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={() => handleOpenDetail(detailDecisionId)}
                      className="px-4 py-2 rounded-lg bg-amber-400 hover:bg-amber-300 text-xs font-bold text-black transition"
                    >
                      Retry
                    </button>
                    <button
                      type="button"
                      onClick={handleCloseDetail}
                      className="px-4 py-2 rounded-lg bg-gray-800 hover:bg-gray-700 text-xs font-semibold text-gray-300 transition"
                    >
                      Close
                    </button>
                  </div>
                </div>
              ) : selectedDecisionDetail && (
                <>
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <span className={`px-2 py-0.5 rounded text-[11px] font-semibold ${getCategoryStyle(selectedDecisionDetail.category).bg} ${getCategoryStyle(selectedDecisionDetail.category).text} border ${getCategoryStyle(selectedDecisionDetail.category).border}`}>
                        {selectedDecisionDetail.category || 'General'}
                      </span>
                      {selectedDecisionDetail.communityName && (
                        <span className="text-xs text-gray-400">
                          in {selectedDecisionDetail.communityName}
                        </span>
                      )}
                      <span className="text-xs text-emerald-400 font-bold ml-auto">
                        {selectedDecisionDetail.status || 'ACTIVE'}
                      </span>
                    </div>
                    <h3 className="text-xl font-bold text-white">
                      {selectedDecisionDetail.title || 'Decision analytics'}
                    </h3>
                    {selectedDecisionDetail.description && (
                      <p className="text-xs sm:text-sm text-gray-400">
                        {selectedDecisionDetail.description}
                      </p>
                    )}
                  </div>

                  {/* Consensus Meter Gauge */}
                  <div className="bg-[#0e1015] border border-gray-800 rounded-xl p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs uppercase tracking-wider font-semibold text-gray-400">
                        Normalized Consensus Score
                      </span>
                      <span className={`px-2.5 py-0.5 rounded text-xs font-bold ${getConsensusColor(toSafeNumber(selectedDecisionDetail.consensusScore)).bg} ${getConsensusColor(toSafeNumber(selectedDecisionDetail.consensusScore)).text}`}>
                        {toSafeNumber(selectedDecisionDetail.consensusScore)}% • {selectedDecisionDetail.consensusRating || 'Calculated'}
                      </span>
                    </div>

                    <div className="w-full bg-gray-800 rounded-full h-3 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${getConsensusColor(toSafeNumber(selectedDecisionDetail.consensusScore)).bar} transition-all duration-700`}
                        style={{ width: `${Math.min(100, toSafeNumber(selectedDecisionDetail.consensusScore))}%` }}
                      />
                    </div>

                    <p className="text-[11px] text-gray-400">
                      Formula: Agreement Index = ((Max Option Share - 1/N) / (1 - 1/N)) × 100. Evaluates vote share concentration beyond an even distribution tie.
                    </p>
                  </div>

                  {/* Options Vote Breakdown */}
                  <div className="space-y-3">
                    <h4 className="text-sm font-semibold text-white">
                      Option Distribution Breakdown ({toSafeNumber(selectedDecisionDetail.totalVotes)} total votes)
                    </h4>
                    <div className="space-y-2.5">
                      {toSafeArray(selectedDecisionDetail.optionsBreakdown).map((opt, index) => (
                        <div key={opt.optionId ?? index} className="bg-gray-900/60 border border-gray-800 rounded-lg p-3 space-y-1.5">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-medium text-white">{opt.optionText || 'Option'}</span>
                            <span className="font-mono text-amber-400 font-bold">
                              {toSafeNumber(opt.voteCount)} votes ({toSafeNumber(opt.percentage)}%)
                            </span>
                          </div>
                          <div className="w-full bg-gray-800 rounded-full h-2 overflow-hidden">
                            <div
                              className="bg-amber-400 h-full rounded-full transition-all duration-500"
                              style={{ width: `${Math.min(100, toSafeNumber(opt.percentage))}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Modal Action Buttons */}
                  <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-800">
                    <button
                      type="button"
                      onClick={handleCloseDetail}
                      className="px-4 py-2 rounded-lg bg-gray-800 hover:bg-gray-700 text-xs font-semibold text-gray-300 transition"
                    >
                      Close
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const targetId = selectedDecisionDetail.decisionId ?? detailDecisionId;
                        if (targetId != null) navigate(`/polls/${targetId}`);
                      }}
                      className="px-4 py-2 rounded-lg bg-amber-400 hover:bg-amber-300 text-xs font-bold text-black transition shadow-md shadow-amber-400/20"
                    >
                      View / Vote in Poll →
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default Analytics;
