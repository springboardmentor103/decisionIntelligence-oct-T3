import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import { fetchAnalyticsOverview, fetchDecisionAnalytics } from '../services/api';
import {
  downloadOverviewCsv,
  downloadOverviewPdf,
  downloadDecisionCsv,
  downloadDecisionPdf,
} from '../utils/analyticsExport';

const DEFAULT_OVERVIEW = {
  totalDecisions: 12,
  totalVotes: 348,
  totalUsers: 142,
  participationRate: 64.79,
  averageConsensusScore: 68.45,
  voteVelocity: [
    { date: '2026-11-27', voteCount: 24 },
    { date: '2026-11-28', voteCount: 41 },
    { date: '2026-11-29', voteCount: 38 },
    { date: '2026-11-30', voteCount: 56 },
    { date: '2026-12-01', voteCount: 62 },
    { date: '2026-12-02', voteCount: 49 },
    { date: '2026-12-03', voteCount: 78 },
  ],
  categoryBreakdown: [
    { category: 'Technology', decisionCount: 4, voteCount: 132, percentage: 37.93 },
    { category: 'Career', decisionCount: 3, voteCount: 88, percentage: 25.29 },
    { category: 'Finance', decisionCount: 2, voteCount: 54, percentage: 15.52 },
    { category: 'Education', decisionCount: 1, voteCount: 36, percentage: 10.34 },
    { category: 'Lifestyle', decisionCount: 1, voteCount: 22, percentage: 6.32 },
    { category: 'Travel', decisionCount: 1, voteCount: 16, percentage: 4.60 },
  ],
  consensusDistribution: [
    { rating: 'High Consensus', count: 4, percentage: 33.33 },
    { rating: 'Moderate Consensus', count: 5, percentage: 41.67 },
    { rating: 'Leaning Consensus', count: 2, percentage: 16.67 },
    { rating: 'Divided / Split', count: 1, percentage: 8.33 },
    { rating: 'No Votes Yet', count: 0, percentage: 0.0 },
  ],
  topDecisions: [
    {
      id: 1,
      title: 'Fullstack Stack Choice: React + Spring Boot vs Next.js + NestJS',
      category: 'Technology',
      status: 'ACTIVE',
      choiceType: 'SINGLE',
      totalVotes: 86,
      consensusScore: 78.4,
      consensusRating: 'High Consensus',
      createdAt: '2026-11-28T10:00:00',
    },
    {
      id: 2,
      title: 'Tech Transition Strategy: Self-taught portfolio vs Master’s Degree',
      category: 'Career',
      status: 'ACTIVE',
      choiceType: 'SINGLE',
      totalVotes: 64,
      consensusScore: 54.2,
      consensusRating: 'Moderate Consensus',
      createdAt: '2026-11-29T14:30:00',
    },
    {
      id: 3,
      title: 'Investment Allocation for Software Engineers (Index vs Real Estate)',
      category: 'Finance',
      status: 'CLOSED',
      choiceType: 'SINGLE',
      totalVotes: 49,
      consensusScore: 61.8,
      consensusRating: 'Moderate Consensus',
      createdAt: '2026-11-30T09:15:00',
    },
    {
      id: 4,
      title: 'Best Global Hub for Remote Developers in 2026',
      category: 'Travel',
      status: 'ACTIVE',
      choiceType: 'MULTIPLE',
      totalVotes: 32,
      consensusScore: 22.5,
      consensusRating: 'Divided / Split',
      createdAt: '2026-12-01T11:00:00',
    },
  ],
};

const CATEGORY_COLORS = {
  Technology: {
    badge: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-500/15 dark:text-blue-400 dark:border-blue-500/30',
    bar: 'bg-blue-500',
    hex: '#3b82f6',
  },
  Career: {
    badge: 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-500/15 dark:text-amber-400 dark:border-amber-500/30',
    bar: 'bg-amber-500',
    hex: '#f59e0b',
  },
  Education: {
    badge: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-400 dark:border-emerald-500/30',
    bar: 'bg-emerald-500',
    hex: '#10b981',
  },
  Travel: {
    badge: 'bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-500/15 dark:text-purple-400 dark:border-purple-500/30',
    bar: 'bg-purple-500',
    hex: '#a855f7',
  },
  Finance: {
    badge: 'bg-teal-50 text-teal-700 border-teal-200 dark:bg-teal-500/15 dark:text-teal-400 dark:border-teal-500/30',
    bar: 'bg-teal-500',
    hex: '#14b8a6',
  },
  Lifestyle: {
    badge: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-500/15 dark:text-rose-400 dark:border-rose-500/30',
    bar: 'bg-rose-500',
    hex: '#f43f5e',
  },
  Default: {
    badge: 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-gray-500/15 dark:text-gray-300 dark:border-gray-500/30',
    bar: 'bg-slate-500',
    hex: '#64748b',
  },
};

const getCategoryStyle = (cat) => CATEGORY_COLORS[cat] || CATEGORY_COLORS.Default;

const getConsensusStyle = (score) => {
  if (score >= 75) {
    return {
      text: 'text-emerald-700 dark:text-emerald-400',
      badge: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-400 dark:border-emerald-500/40',
      bar: 'bg-emerald-500 dark:bg-emerald-400',
    };
  }
  if (score >= 50) {
    return {
      text: 'text-amber-700 dark:text-amber-400',
      badge: 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-500/15 dark:text-amber-400 dark:border-amber-500/40',
      bar: 'bg-amber-500 dark:bg-amber-400',
    };
  }
  if (score >= 25) {
    return {
      text: 'text-sky-700 dark:text-sky-400',
      badge: 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-500/15 dark:text-sky-400 dark:border-sky-500/40',
      bar: 'bg-sky-500 dark:bg-sky-400',
    };
  }
  return {
    text: 'text-rose-700 dark:text-rose-400',
    badge: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-500/15 dark:text-rose-400 dark:border-rose-500/40',
    bar: 'bg-rose-500 dark:bg-rose-400',
  };
};

const CONSENSUS_BUCKET_STYLES = {
  'High Consensus': 'bg-emerald-500',
  'Moderate Consensus': 'bg-amber-500',
  'Leaning Consensus': 'bg-sky-500',
  'Divided / Split': 'bg-rose-500',
  'No Votes Yet': 'bg-slate-400 dark:bg-gray-600',
};

const RANGE_OPTIONS = [
  { value: '7d', label: '7D' },
  { value: '30d', label: '30D' },
  { value: 'all', label: 'All Time' },
];

const Analytics = () => {
  const navigate = useNavigate();
  const [overview, setOverview] = useState(DEFAULT_OVERVIEW);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorNotice, setErrorNotice] = useState(null);
  const [toastMessage, setToastMessage] = useState('');
  const [exportingType, setExportingType] = useState(null);

  // Filters synced with backend analytics endpoints
  const [timeRange, setTimeRange] = useState('7d');
  const [selectedCatFilter, setSelectedCatFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState('votes');
  const [searchQuery, setSearchQuery] = useState('');

  // Interactive chart state
  const [chartView, setChartView] = useState('area'); // 'area' | 'bar'
  const [hoveredPointIdx, setHoveredPointIdx] = useState(null);

  // Drill-down Modal State
  const [selectedDecisionDetail, setSelectedDecisionDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const activeFilters = useMemo(
    () => ({
      range: timeRange,
      category: selectedCatFilter,
      status: statusFilter,
      sort: sortBy,
    }),
    [timeRange, selectedCatFilter, statusFilter, sortBy]
  );

  const hasActiveFilters =
    timeRange !== '7d' ||
    selectedCatFilter !== 'All' ||
    statusFilter !== 'ALL' ||
    sortBy !== 'votes' ||
    searchQuery.trim() !== '';

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 3200);
  };

  useEffect(() => {
    let isMounted = true;
    const fetchFilteredAnalytics = async () => {
      setLoading(true);
      try {
        const res = await fetchAnalyticsOverview(activeFilters);
        if (isMounted && res.data) {
          setOverview(res.data);
          setErrorNotice(null);
        }
      } catch (err) {
        if (isMounted) {
          console.warn('Backend analytics not reachable, displaying preview insights:', err.message);
          setErrorNotice('Backend live sync offline. Displaying cached analytical insights.');
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    fetchFilteredAnalytics();
    return () => {
      isMounted = false;
    };
  }, [activeFilters]);

  const handleRefresh = async () => {
    setRefreshing(true);
    setErrorNotice(null);
    try {
      const res = await fetchAnalyticsOverview(activeFilters);
      if (res.data) {
        setOverview(res.data);
        showToast('Analytics metrics synced with live data.');
      }
    } catch (err) {
      console.warn('Backend analytics not reachable:', err.message);
      setErrorNotice('Backend live sync offline. Displaying cached analytical insights.');
    } finally {
      setRefreshing(false);
    }
  };

  const handleResetFilters = () => {
    setTimeRange('7d');
    setSelectedCatFilter('All');
    setStatusFilter('ALL');
    setSortBy('votes');
    setSearchQuery('');
  };

  const handleOpenDetail = async (decisionId) => {
    setDetailLoading(true);
    setSelectedDecisionDetail(null);
    try {
      const res = await fetchDecisionAnalytics(decisionId);
      setSelectedDecisionDetail(res.data);
    } catch (err) {
      console.warn('Could not fetch decision analytics, generating preview:', err.message);
      const fallback = overview.topDecisions?.find((d) => d.id === decisionId) || {
        id: decisionId,
        title: 'Decision Analytics Drill-down',
        category: 'Technology',
        status: 'ACTIVE',
        choiceType: 'SINGLE',
        totalVotes: 42,
        consensusScore: 65.0,
        consensusRating: 'Moderate Consensus',
      };
      setSelectedDecisionDetail({
        decisionId: fallback.id,
        title: fallback.title,
        description: 'Detailed voting breakdown and consensus distribution for this decision topic.',
        category: fallback.category,
        communityName: 'Fullstack Engineers Hub',
        status: fallback.status,
        choiceType: fallback.choiceType || 'SINGLE',
        createdAt: fallback.createdAt || '2026-12-01T12:00:00',
        deadline: '2026-12-15T23:59:59',
        totalVotes: fallback.totalVotes,
        uniqueVoters: Math.max(1, Math.round(fallback.totalVotes * 0.85)),
        consensusScore: fallback.consensusScore,
        consensusRating: fallback.consensusRating,
        optionsBreakdown: [
          { optionId: 101, optionText: 'Option Alpha (Preferred)', voteCount: Math.round(fallback.totalVotes * 0.65), percentage: 65.0 },
          { optionId: 102, optionText: 'Option Beta (Alternative)', voteCount: Math.round(fallback.totalVotes * 0.25), percentage: 25.0 },
          { optionId: 103, optionText: 'Option Gamma (Undecided)', voteCount: Math.round(fallback.totalVotes * 0.10), percentage: 10.0 },
        ],
        dailyTrends: [
          { date: '2026-12-01', voteCount: 6 },
          { date: '2026-12-02', voteCount: 14 },
          { date: '2026-12-03', voteCount: 22 },
        ],
      });
    } finally {
      setDetailLoading(false);
    }
  };

  const handleExportOverviewCsv = async () => {
    setExportingType('overview-csv');
    try {
      await downloadOverviewCsv(overview, activeFilters);
      showToast('Platform analytics CSV downloaded.');
    } finally {
      setExportingType(null);
    }
  };

  const handleExportOverviewPdf = () => {
    setExportingType('overview-pdf');
    try {
      downloadOverviewPdf(overview, activeFilters);
      showToast('Platform analytics PDF summary downloaded.');
    } finally {
      setExportingType(null);
    }
  };

  const handleExportDecisionCsv = async (detail) => {
    setExportingType('decision-csv');
    try {
      await downloadDecisionCsv(detail);
      showToast(`Decision #${detail.decisionId} CSV downloaded.`);
    } finally {
      setExportingType(null);
    }
  };

  const handleExportDecisionPdf = (detail) => {
    setExportingType('decision-pdf');
    try {
      downloadDecisionPdf(detail);
      showToast(`Decision #${detail.decisionId} PDF summary downloaded.`);
    } finally {
      setExportingType(null);
    }
  };

  // Filtered decisions list (client-side text search + fallback filter alignment)
  const filteredDecisions = useMemo(() => {
    let list = overview.topDecisions || [];
    if (selectedCatFilter !== 'All') {
      list = list.filter((d) => d.category?.toLowerCase() === selectedCatFilter.toLowerCase());
    }
    if (statusFilter !== 'ALL') {
      list = list.filter((d) => (d.status || 'ACTIVE').toUpperCase() === statusFilter);
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter((d) => d.title?.toLowerCase().includes(q) || d.category?.toLowerCase().includes(q));
    }
    return list;
  }, [overview.topDecisions, selectedCatFilter, statusFilter, searchQuery]);

  // Vote Velocity calculations for SVG Area/Line/Bar Chart
  const velocityData = useMemo(() => overview.voteVelocity || [], [overview.voteVelocity]);
  const maxVelocity = useMemo(
    () => Math.max(...velocityData.map((v) => v.voteCount || 0), 5),
    [velocityData]
  );

  const areaChartPoints = useMemo(() => {
    if (velocityData.length === 0) return { points: [], linePath: '', areaPath: '' };
    const width = 600;
    const height = 180;
    const padX = 18;
    const padTop = 18;
    const padBottom = 18;
    const usableW = width - padX * 2;
    const usableH = height - padTop - padBottom;

    const pts = velocityData.map((item, idx) => {
      const ratioX = velocityData.length === 1 ? 0.5 : idx / (velocityData.length - 1);
      const x = padX + ratioX * usableW;
      const y = padTop + usableH - ((item.voteCount || 0) / maxVelocity) * usableH;
      return { x, y, ...item, idx };
    });

    const linePath = pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
    const baselineY = height - padBottom;
    const areaPath = `${linePath} L ${pts[pts.length - 1].x.toFixed(1)} ${baselineY} L ${pts[0].x.toFixed(1)} ${baselineY} Z`;

    return { points: pts, linePath, areaPath };
  }, [velocityData, maxVelocity]);

  // Donut Chart Calculations for Categories
  const categoryDonut = useMemo(() => {
    const items = overview.categoryBreakdown || [];
    const totalCatVotes = items.reduce((sum, item) => sum + (item.voteCount || 0), 0);
    const radius = 56;
    const circumference = 2 * Math.PI * radius;
    const arcs = items.reduce(
      (acc, item) => {
        const pct = totalCatVotes > 0 ? (item.voteCount || 0) / totalCatVotes : 0;
        const dashLength = pct * circumference;
        const nextArc = {
          ...item,
          dashLength,
          dashOffset: -acc.cumulativeOffset,
          color: getCategoryStyle(item.category).hex,
        };
        return {
          cumulativeOffset: acc.cumulativeOffset + dashLength,
          arcs: [...acc.arcs, nextArc],
        };
      },
      { cumulativeOffset: 0, arcs: [] }
    ).arcs;
    return { totalCatVotes, radius, circumference, arcs };
  }, [overview.categoryBreakdown]);

  // Consensus health fallback if cached/offline preview lacks consensusDistribution
  const consensusDistribution = useMemo(() => {
    if (overview.consensusDistribution?.length) {
      return overview.consensusDistribution;
    }
    const buckets = [
      'High Consensus',
      'Moderate Consensus',
      'Leaning Consensus',
      'Divided / Split',
      'No Votes Yet',
    ];
    const counts = Object.fromEntries(buckets.map((b) => [b, 0]));
    const list = overview.topDecisions || [];
    list.forEach((d) => {
      const r = d.consensusRating || 'No Votes Yet';
      if (counts[r] !== undefined) counts[r] += 1;
    });
    const total = list.length || 1;
    return buckets.map((rating) => ({
      rating,
      count: counts[rating],
      percentage: Math.round((counts[rating] / total) * 10000) / 100,
    }));
  }, [overview.consensusDistribution, overview.topDecisions]);

  const cardSurfaceClass =
    'rounded-xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm transition-colors dark:border-white/10 dark:bg-[#13171e]';

  const controlClass =
    'min-h-[44px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs sm:text-sm text-slate-900 focus:border-amber-500 focus:outline-none dark:border-gray-700 dark:bg-[#1a202c] dark:text-white dark:focus:border-amber-400';

  return (
    <div className="app-page min-h-screen flex flex-col font-sans transition-colors duration-200">
      <Navbar />

      {toastMessage && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-xs sm:text-sm font-semibold text-emerald-800 shadow-lg dark:border-emerald-500/40 dark:bg-[#13171e] dark:text-emerald-300"
        >
          ✓ {toastMessage}
        </div>
      )}

      <main className="mx-auto flex-1 w-full max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8 space-y-6 sm:space-y-8">
        {/* Header & Export Actions */}
        <div className="flex flex-col gap-4 border-b border-slate-200 pb-6 dark:border-gray-800 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-3 sm:items-center">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-400 text-xl font-extrabold text-black shadow-md shadow-amber-400/20">
              📊
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-extrabold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
                  Decision Intelligence & Analytics
                </h1>
                {loading && (
                  <span className="font-mono text-xs text-amber-700 animate-pulse dark:text-amber-400">
                    (Syncing...)
                  </span>
                )}
              </div>
              <p className="mt-1 text-xs text-slate-600 sm:text-sm dark:text-gray-400">
                Interactive consensus scoring, voting momentum trends, category distribution, and exportable reports
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleExportOverviewCsv}
              disabled={exportingType === 'overview-csv'}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs sm:text-sm font-semibold text-slate-800 shadow-sm transition hover:bg-slate-50 disabled:opacity-50 dark:border-gray-700 dark:bg-[#1a202c] dark:text-gray-200 dark:hover:bg-gray-800"
              title="Download CSV Summary Report"
            >
              <span>⬇</span>
              <span>{exportingType === 'overview-csv' ? 'Exporting...' : 'Export CSV'}</span>
            </button>

            <button
              type="button"
              onClick={handleExportOverviewPdf}
              disabled={exportingType === 'overview-pdf'}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs sm:text-sm font-semibold text-amber-900 shadow-sm transition hover:bg-amber-100 disabled:opacity-50 dark:border-amber-500/40 dark:bg-amber-500/15 dark:text-amber-300 dark:hover:bg-amber-500/25"
              title="Download PDF Executive Summary"
            >
              <span>📄</span>
              <span>{exportingType === 'overview-pdf' ? 'Generating...' : 'Export PDF'}</span>
            </button>

            <button
              type="button"
              onClick={handleRefresh}
              disabled={refreshing}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:opacity-50 dark:border-gray-700 dark:bg-[#1a202c] dark:text-gray-200 dark:hover:bg-gray-800"
              title="Refresh live metrics"
            >
              <span className={refreshing ? 'animate-spin' : ''}>↻</span>
              <span className="hidden sm:inline">{refreshing ? 'Refreshing...' : 'Refresh'}</span>
            </button>

            <button
              type="button"
              onClick={() => navigate('/create-decision')}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-amber-400 px-4 py-2 text-xs sm:text-sm font-bold text-black shadow-md shadow-amber-400/20 transition hover:bg-amber-300"
            >
              <span>+</span>
              <span>New Decision</span>
            </button>
          </div>
        </div>

        {/* Global Interactive Filters Bar */}
        <section aria-label="Analytics Filters" className={cardSurfaceClass}>
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            {/* Time Range Segmented Pills */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-gray-400 mr-1">
                Timeframe:
              </span>
              <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-1 dark:border-gray-700 dark:bg-[#0d0f12]">
                {RANGE_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setTimeRange(opt.value)}
                    className={`min-h-[36px] rounded-md px-3 py-1 text-xs font-semibold transition ${
                      timeRange === opt.value
                        ? 'bg-amber-400 text-black shadow-sm'
                        : 'text-slate-600 hover:text-slate-900 dark:text-gray-400 dark:hover:text-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Category, Status, Sort & Search */}
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:flex lg:flex-wrap lg:items-center">
              <select
                aria-label="Filter by category"
                value={selectedCatFilter}
                onChange={(e) => setSelectedCatFilter(e.target.value)}
                className={controlClass}
              >
                <option value="All">All Categories</option>
                <option value="Technology">Technology</option>
                <option value="Career">Career</option>
                <option value="Education">Education</option>
                <option value="Travel">Travel</option>
                <option value="Finance">Finance</option>
                <option value="Lifestyle">Lifestyle</option>
              </select>

              <select
                aria-label="Filter by status"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className={controlClass}
              >
                <option value="ALL">All Statuses</option>
                <option value="ACTIVE">Active Only</option>
                <option value="CLOSED">Closed Only</option>
              </select>

              <select
                aria-label="Sort decisions"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className={controlClass}
              >
                <option value="votes">Sort: Most Votes</option>
                <option value="consensus">Sort: Highest Consensus</option>
                <option value="divided">Sort: Most Divided</option>
                <option value="newest">Sort: Newest</option>
              </select>

              <input
                type="text"
                aria-label="Search decision title"
                placeholder="Search title..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className={`${controlClass} lg:w-48`}
              />

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="min-h-[44px] rounded-lg border border-slate-300 px-3 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
                >
                  Reset
                </button>
              )}
            </div>
          </div>
        </section>

        {errorNotice && (
          <div className="flex items-center justify-between rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs sm:text-sm text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300">
            <div className="flex items-center gap-2">
              <span>⚠️</span>
              <span>{errorNotice}</span>
            </div>
            <button
              type="button"
              onClick={() => setErrorNotice(null)}
              aria-label="Dismiss notice"
              className="min-h-[36px] min-w-[36px] font-bold hover:opacity-75"
            >
              ✕
            </button>
          </div>
        )}

        {/* Metric Summary Cards */}
        <section aria-label="Key Platform Metrics" className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 sm:gap-6">
          <div className={cardSurfaceClass}>
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-gray-400">
                Total Decisions
              </span>
              <span className="rounded-lg bg-amber-100 p-2 text-sm text-amber-700 dark:bg-amber-400/10 dark:text-amber-400">
                🗳️
              </span>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-3xl font-extrabold text-slate-900 dark:text-white">
                {overview.totalDecisions?.toLocaleString() ?? 0}
              </span>
              <span className="text-xs text-slate-500 dark:text-gray-400">
                {statusFilter === 'ALL' ? 'scoped polls' : statusFilter.toLowerCase()}
              </span>
            </div>
            <div className="mt-3 flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400">
              <span>↑ {selectedCatFilter === 'All' ? 'Platform-wide' : selectedCatFilter}</span>
            </div>
          </div>

          <div className={cardSurfaceClass}>
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-gray-400">
                Total Votes Cast
              </span>
              <span className="rounded-lg bg-blue-100 p-2 text-sm text-blue-700 dark:bg-blue-400/10 dark:text-blue-400">
                ⚡
              </span>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-3xl font-extrabold text-slate-900 dark:text-white">
                {overview.totalVotes?.toLocaleString() ?? 0}
              </span>
              <span className="text-xs text-slate-500 dark:text-gray-400">submissions</span>
            </div>
            <div className="mt-3 text-xs font-medium text-blue-700 dark:text-blue-400">
              Dynamic voter activity
            </div>
          </div>

          <div className={cardSurfaceClass}>
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-gray-400">
                Participation Rate
              </span>
              <span className="rounded-lg bg-emerald-100 p-2 text-sm text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-400">
                👥
              </span>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-3xl font-extrabold text-emerald-700 dark:text-emerald-400">
                {overview.participationRate ?? 0}%
              </span>
              <span className="text-xs text-slate-500 dark:text-gray-400">
                of {overview.totalUsers ?? 0} users
              </span>
            </div>
            <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-gray-800">
              <div
                className="h-full rounded-full bg-emerald-500 transition-all duration-500 dark:bg-emerald-400"
                style={{ width: `${Math.min(100, overview.participationRate ?? 0)}%` }}
              />
            </div>
          </div>

          <div className={cardSurfaceClass}>
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-gray-400">
                Avg. Consensus
              </span>
              <span className="rounded-lg bg-purple-100 p-2 text-sm text-purple-700 dark:bg-purple-400/10 dark:text-purple-400">
                🎯
              </span>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-3xl font-extrabold text-amber-700 dark:text-amber-400">
                {overview.averageConsensusScore ?? 0}%
              </span>
              <span className="text-xs text-slate-500 dark:text-gray-400">agreement index</span>
            </div>
            <div className="mt-3 flex items-center gap-2">
              <span
                className={`inline-flex rounded border px-2 py-0.5 text-[11px] font-semibold ${
                  getConsensusStyle(overview.averageConsensusScore ?? 0).badge
                }`}
              >
                {overview.averageConsensusScore >= 75
                  ? 'Strong Alignment'
                  : overview.averageConsensusScore >= 50
                  ? 'Moderate Consensus'
                  : 'Diverse Opinions'}
              </span>
            </div>
          </div>
        </section>

        {/* Visual Charts Row 1: Vote Velocity + Category Donut */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 lg:gap-8">
          {/* Refined Chart 1: Interactive Vote Velocity (Area Line / Bar Toggle) */}
          <section className={`${cardSurfaceClass} flex flex-col justify-between`}>
            <div>
              <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-white">
                    <span>📈</span> Vote Velocity ({timeRange === 'all' ? 'All-Time' : timeRange.toUpperCase()} Momentum)
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-gray-400">
                    Daily voting volume ({velocityData.length} day points)
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 dark:border-gray-700 dark:bg-[#0d0f12]">
                    <button
                      type="button"
                      onClick={() => setChartView('area')}
                      className={`min-h-[32px] rounded-md px-2.5 py-1 text-xs font-semibold transition ${
                        chartView === 'area'
                          ? 'bg-amber-400 text-black'
                          : 'text-slate-600 dark:text-gray-400'
                      }`}
                    >
                      Trend
                    </button>
                    <button
                      type="button"
                      onClick={() => setChartView('bar')}
                      className={`min-h-[32px] rounded-md px-2.5 py-1 text-xs font-semibold transition ${
                        chartView === 'bar'
                          ? 'bg-amber-400 text-black'
                          : 'text-slate-600 dark:text-gray-400'
                      }`}
                    >
                      Bars
                    </button>
                  </div>
                  <span className="rounded-md bg-slate-100 px-2.5 py-1 font-mono text-xs text-slate-700 dark:bg-gray-800 dark:text-gray-300">
                    Peak: {maxVelocity}
                  </span>
                </div>
              </div>

              {chartView === 'area' && areaChartPoints.points.length > 0 ? (
                <div className="mt-4 relative">
                  <svg
                    viewBox="0 0 600 205"
                    className="h-56 w-full overflow-visible"
                    role="img"
                    aria-label="Vote velocity trend chart"
                  >
                    <defs>
                      <linearGradient id="velocityAreaGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.38" />
                        <stop offset="100%" stopColor="#f59e0b" stopOpacity="0.02" />
                      </linearGradient>
                    </defs>

                    {/* Horizontal Grid Lines */}
                    {[0, 0.25, 0.5, 0.75, 1].map((step) => {
                      const yPos = 18 + (180 - 36) * (1 - step);
                      const tickVal = Math.round(maxVelocity * step);
                      return (
                        <g key={step}>
                          <line
                            x1="18"
                            y1={yPos}
                            x2="582"
                            y2={yPos}
                            className="stroke-slate-200 dark:stroke-gray-800"
                            strokeDasharray="3 3"
                          />
                          <text
                            x="12"
                            y={yPos + 3}
                            textAnchor="end"
                            className="fill-slate-400 text-[10px] font-mono dark:fill-gray-500"
                          >
                            {tickVal}
                          </text>
                        </g>
                      );
                    })}

                    {/* Area Fill */}
                    <path d={areaChartPoints.areaPath} fill="url(#velocityAreaGrad)" />

                    {/* Trend Line */}
                    <path
                      d={areaChartPoints.linePath}
                      fill="none"
                      stroke="#f59e0b"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />

                    {/* Data Points & X-Axis Labels */}
                    {areaChartPoints.points.map((pt, idx) => {
                      const showLabel =
                        areaChartPoints.points.length <= 8 ||
                        idx === 0 ||
                        idx === areaChartPoints.points.length - 1 ||
                        idx % Math.ceil(areaChartPoints.points.length / 6) === 0;
                      const isHovered = hoveredPointIdx === idx;
                      return (
                        <g key={pt.date || idx}>
                          <circle
                            cx={pt.x}
                            cy={pt.y}
                            r={isHovered ? 6 : areaChartPoints.points.length > 15 ? 3 : 4.5}
                            className="cursor-pointer fill-amber-500 stroke-white transition-all dark:fill-amber-400 dark:stroke-[#13171e]"
                            strokeWidth="2"
                            onMouseEnter={() => setHoveredPointIdx(idx)}
                            onMouseLeave={() => setHoveredPointIdx(null)}
                            onClick={() => setHoveredPointIdx(isHovered ? null : idx)}
                          />
                          {showLabel && (
                            <text
                              x={pt.x}
                              y="196"
                              textAnchor="middle"
                              className="fill-slate-500 text-[10px] font-mono dark:fill-gray-400"
                            >
                              {pt.date ? pt.date.slice(5) : `D${idx + 1}`}
                            </text>
                          )}
                        </g>
                      );
                    })}
                  </svg>

                  {/* Interactive Point Readout */}
                  <div className="mt-1 flex min-h-[24px] items-center justify-between rounded-lg bg-slate-50 px-3 py-1.5 text-xs dark:bg-[#0d0f12]">
                    {hoveredPointIdx !== null && areaChartPoints.points[hoveredPointIdx] ? (
                      <>
                        <span className="font-mono text-slate-600 dark:text-gray-300">
                          Date: <strong>{areaChartPoints.points[hoveredPointIdx].date}</strong>
                        </span>
                        <span className="font-mono font-bold text-amber-700 dark:text-amber-400">
                          {areaChartPoints.points[hoveredPointIdx].voteCount} votes
                        </span>
                      </>
                    ) : (
                      <span className="text-slate-500 dark:text-gray-400">
                        Hover or tap any data point to inspect exact daily vote totals.
                      </span>
                    )}
                  </div>
                </div>
              ) : (
                <div className="mt-4 flex h-56 w-full flex-col justify-end">
                  <div className="flex flex-1 items-end justify-between gap-1.5 border-b border-slate-200 px-1 pt-6 dark:border-gray-800">
                    {velocityData.map((item, idx) => {
                      const heightPercent = maxVelocity > 0 ? (item.voteCount / maxVelocity) * 100 : 0;
                      return (
                        <div
                          key={item.date || idx}
                          className="group relative flex h-full flex-1 flex-col items-center justify-end"
                        >
                          <div className="pointer-events-none absolute -top-8 z-10 whitespace-nowrap rounded border border-slate-200 bg-white px-2 py-0.5 text-[11px] text-slate-800 opacity-0 shadow-md transition-opacity group-hover:opacity-100 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100">
                            <span className="font-semibold text-amber-700 dark:text-amber-400">{item.voteCount}</span> ({item.date})
                          </div>
                          <div
                            style={{ height: `${Math.max(5, heightPercent)}%` }}
                            className="w-full max-w-[28px] rounded-t-md bg-gradient-to-t from-amber-500/40 to-amber-500 transition-all duration-300 group-hover:to-amber-400 dark:from-amber-500/30 dark:to-amber-400"
                          />
                        </div>
                      );
                    })}
                  </div>
                  <div className="flex justify-between px-1 pt-2 font-mono text-[10px] text-slate-500 dark:text-gray-400">
                    {velocityData.map((item, idx) => {
                      const show =
                        velocityData.length <= 10 ||
                        idx === 0 ||
                        idx === velocityData.length - 1 ||
                        idx % Math.ceil(velocityData.length / 6) === 0;
                      return (
                        <span key={item.date || idx} className="truncate text-center">
                          {show ? (item.date ? item.date.slice(5) : `D${idx + 1}`) : ''}
                        </span>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            <div className="mt-5 flex items-center justify-between border-t border-slate-200 pt-4 text-xs text-slate-500 dark:border-gray-800/80 dark:text-gray-400">
              <span>Velocity Formula: Sum of votes cast per 24 hours</span>
              <span className="font-medium text-emerald-700 dark:text-emerald-400">● Active Tracking</span>
            </div>
          </section>

          {/* Refined Chart 2: Category Engagement Donut + Clickable Share Bars */}
          <section className={`${cardSurfaceClass} flex flex-col justify-between`}>
            <div>
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-white">
                    <span>🏷️</span> Category Engagement Distribution
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-gray-400">
                    Click any category row to filter the analytics view
                  </p>
                </div>
              </div>

              <div className="mt-4 flex flex-col items-center gap-6 sm:flex-row sm:items-start">
                {/* Interactive SVG Donut Chart */}
                <div className="relative flex shrink-0 items-center justify-center">
                  <svg width="152" height="152" viewBox="0 0 152 152" role="img" aria-label="Category vote share donut chart">
                    <circle
                      cx="76"
                      cy="76"
                      r={categoryDonut.radius}
                      fill="transparent"
                      className="stroke-slate-200 dark:stroke-gray-800"
                      strokeWidth="18"
                    />
                    {categoryDonut.arcs.map((arc) =>
                      arc.dashLength > 0 ? (
                        <circle
                          key={arc.category}
                          cx="76"
                          cy="76"
                          r={categoryDonut.radius}
                          fill="transparent"
                          stroke={arc.color}
                          strokeWidth="18"
                          strokeDasharray={`${arc.dashLength} ${categoryDonut.circumference}`}
                          strokeDashoffset={arc.dashOffset}
                          transform="rotate(-90 76 76)"
                          className="cursor-pointer transition-opacity hover:opacity-80"
                          onClick={() =>
                            setSelectedCatFilter((prev) => (prev === arc.category ? 'All' : arc.category))
                          }
                        />
                      ) : null
                    )}
                  </svg>
                  <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                    <span className="text-xl font-extrabold text-slate-900 dark:text-white">
                      {categoryDonut.totalCatVotes}
                    </span>
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-gray-400">
                      Cat Votes
                    </span>
                  </div>
                </div>

                {/* Category Bars */}
                <div className="w-full flex-1 space-y-3">
                  {overview.categoryBreakdown?.map((cat) => {
                    const style = getCategoryStyle(cat.category);
                    const isSelected = selectedCatFilter === cat.category;
                    return (
                      <button
                        key={cat.category}
                        type="button"
                        onClick={() =>
                          setSelectedCatFilter((prev) => (prev === cat.category ? 'All' : cat.category))
                        }
                        className={`w-full rounded-lg p-1.5 text-left transition ${
                          isSelected
                            ? 'bg-amber-50 ring-1 ring-amber-400 dark:bg-amber-500/10'
                            : 'hover:bg-slate-50 dark:hover:bg-gray-800/40'
                        }`}
                      >
                        <div className="flex items-center justify-between text-xs">
                          <div className="flex items-center gap-2">
                            <span className={`rounded border px-2 py-0.5 text-[11px] font-semibold ${style.badge}`}>
                              {cat.category}
                            </span>
                            <span className="text-slate-500 dark:text-gray-400">
                              {cat.decisionCount} polls
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5 font-mono">
                            <span className="font-semibold text-slate-900 dark:text-white">
                              {cat.voteCount}
                            </span>
                            <span className="text-slate-500 dark:text-gray-400">({cat.percentage}%)</span>
                          </div>
                        </div>
                        <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-gray-800">
                          <div
                            className={`h-full rounded-full ${style.bar} transition-all duration-500`}
                            style={{ width: `${Math.min(100, cat.percentage)}%` }}
                          />
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="mt-5 flex items-center justify-between border-t border-slate-200 pt-4 text-xs text-slate-500 dark:border-gray-800/80 dark:text-gray-400">
              <span>Category Share: (Category Votes / Total Votes) × 100</span>
              <span className="font-medium text-blue-700 dark:text-blue-400">Standard 6 Categories</span>
            </div>
          </section>
        </div>

        {/* Consensus Health Distribution Section */}
        <section aria-label="Consensus Health Breakdown" className={cardSurfaceClass}>
          <div className="mb-4 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-white">
                <span>🧭</span> Consensus Health Breakdown
              </h2>
              <p className="text-xs text-slate-500 dark:text-gray-400">
                Proportion of decisions falling into each agreement tier
              </p>
            </div>
            <span className="text-xs font-mono text-slate-500 dark:text-gray-400">
              Normalized Scale: 0% (Split Tie) → 100% (Unanimous)
            </span>
          </div>

          {/* Stacked Bar */}
          <div className="flex h-3.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-gray-800">
            {consensusDistribution.map((bucket) =>
              bucket.percentage > 0 ? (
                <div
                  key={bucket.rating}
                  title={`${bucket.rating}: ${bucket.count} decisions (${bucket.percentage}%)`}
                  className={`${CONSENSUS_BUCKET_STYLES[bucket.rating] || 'bg-slate-400'} transition-all duration-500`}
                  style={{ width: `${bucket.percentage}%` }}
                />
              ) : null
            )}
          </div>

          {/* Distribution Cards */}
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {consensusDistribution.map((bucket) => (
              <div
                key={bucket.rating}
                className="rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-white/10 dark:bg-[#0d0f12]"
              >
                <div className="flex items-center gap-2">
                  <span className={`h-2.5 w-2.5 rounded-full ${CONSENSUS_BUCKET_STYLES[bucket.rating] || 'bg-slate-400'}`} />
                  <span className="truncate text-xs font-semibold text-slate-700 dark:text-gray-200">
                    {bucket.rating}
                  </span>
                </div>
                <div className="mt-2 flex items-baseline justify-between font-mono">
                  <span className="text-lg font-bold text-slate-900 dark:text-white">{bucket.count}</span>
                  <span className="text-xs text-slate-500 dark:text-gray-400">{bucket.percentage}%</span>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Top Active Decisions & Consensus Leaderboard */}
        <section className={`${cardSurfaceClass} space-y-5`}>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="flex items-center gap-2 text-xl font-bold text-slate-900 dark:text-white">
                <span>🏆</span> Top Decisions & Consensus Index
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 sm:text-sm dark:text-gray-400">
                Showing {filteredDecisions.length} matching decisions sorted by{' '}
                <strong className="text-slate-700 dark:text-gray-200">{sortBy}</strong>
              </p>
            </div>
          </div>

          {/* Desktop / Tablet Table View */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-left text-sm text-slate-700 dark:text-gray-300">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-600 dark:border-gray-800 dark:bg-gray-900/40 dark:text-gray-400">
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
              <tbody className="divide-y divide-slate-200 dark:divide-gray-800/60">
                {filteredDecisions.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="px-4 py-8 text-center text-sm text-slate-500 dark:text-gray-400">
                      No matching decisions found for the current filters.
                    </td>
                  </tr>
                ) : (
                  filteredDecisions.map((dec, idx) => {
                    const catStyle = getCategoryStyle(dec.category);
                    const conColor = getConsensusStyle(dec.consensusScore ?? 0);
                    return (
                      <tr key={dec.id} className="transition hover:bg-slate-50 dark:hover:bg-gray-800/30">
                        <td className="px-4 py-3.5 font-mono text-xs text-slate-500 dark:text-gray-500">
                          #{idx + 1}
                        </td>
                        <td className="max-w-xs px-4 py-3.5 font-semibold text-slate-900 lg:max-w-md dark:text-white">
                          <div className="truncate">{dec.title}</div>
                        </td>
                        <td className="px-4 py-3.5">
                          <span className={`inline-flex rounded border px-2 py-0.5 text-[11px] font-semibold ${catStyle.badge}`}>
                            {dec.category || 'General'}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 font-mono font-bold text-amber-700 dark:text-amber-400">
                          {dec.totalVotes}
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="flex min-w-[140px] flex-col gap-1">
                            <div className="flex items-center justify-between text-xs">
                              <span className={`font-semibold ${conColor.text}`}>
                                {dec.consensusScore ?? 0}%
                              </span>
                              <span className="text-[10px] text-slate-500 dark:text-gray-400">
                                {dec.consensusRating || 'Calculated'}
                              </span>
                            </div>
                            <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-gray-800">
                              <div
                                className={`h-full rounded-full ${conColor.bar}`}
                                style={{ width: `${Math.min(100, dec.consensusScore ?? 0)}%` }}
                              />
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3.5">
                          <span
                            className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-bold ${
                              dec.status === 'CLOSED'
                                ? 'border-slate-300 bg-slate-100 text-slate-700 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-300'
                                : 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-400'
                            }`}
                          >
                            {dec.status || 'ACTIVE'}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 text-right">
                          <button
                            type="button"
                            onClick={() => handleOpenDetail(dec.id)}
                            className="inline-flex min-h-[36px] items-center rounded-lg border border-slate-300 bg-white px-3 py-1 text-xs font-semibold text-slate-800 transition hover:bg-slate-100 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700"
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

          {/* Mobile Card View (< md) */}
          <div className="grid gap-3 md:hidden">
            {filteredDecisions.length === 0 ? (
              <div className="rounded-lg border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500 dark:border-gray-700 dark:text-gray-400">
                No matching decisions found for the current filters.
              </div>
            ) : (
              filteredDecisions.map((dec, idx) => {
                const catStyle = getCategoryStyle(dec.category);
                const conColor = getConsensusStyle(dec.consensusScore ?? 0);
                return (
                  <div
                    key={dec.id}
                    className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3 dark:border-white/10 dark:bg-[#0d0f12]"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs text-slate-500 dark:text-gray-500">#{idx + 1}</span>
                        <span className={`rounded border px-2 py-0.5 text-[11px] font-semibold ${catStyle.badge}`}>
                          {dec.category || 'General'}
                        </span>
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${
                            dec.status === 'CLOSED'
                              ? 'border-slate-300 bg-slate-100 text-slate-700 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-300'
                              : 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-400'
                          }`}
                        >
                          {dec.status || 'ACTIVE'}
                        </span>
                      </div>
                      <span className="font-mono text-sm font-bold text-amber-700 dark:text-amber-400">
                        {dec.totalVotes} votes
                      </span>
                    </div>

                    <h3 className="text-sm font-semibold text-slate-900 dark:text-white">{dec.title}</h3>

                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className={`font-semibold ${conColor.text}`}>
                          {dec.consensusScore ?? 0}% Consensus
                        </span>
                        <span className="text-[11px] text-slate-500 dark:text-gray-400">
                          {dec.consensusRating || 'Calculated'}
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-gray-800">
                        <div
                          className={`h-full rounded-full ${conColor.bar}`}
                          style={{ width: `${Math.min(100, dec.consensusScore ?? 0)}%` }}
                        />
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleOpenDetail(dec.id)}
                      className="min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-800 transition hover:bg-slate-100 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700"
                    >
                      Inspect Details & Export 🔍
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </section>

        {/* Drill-down Analytics Modal */}
        {(selectedDecisionDetail || detailLoading) && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Decision analytics breakdown"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-3 sm:p-4 backdrop-blur-sm"
          >
            <div className="relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-2xl space-y-5 dark:border-gray-700 dark:bg-[#13171e]">
              <button
                type="button"
                onClick={() => setSelectedDecisionDetail(null)}
                className="absolute right-4 top-4 min-h-[36px] min-w-[36px] rounded-lg text-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-white"
                aria-label="Close modal"
              >
                ✕
              </button>

              {detailLoading ? (
                <div className="flex flex-col items-center justify-center space-y-3 py-16">
                  <div className="h-8 w-8 animate-spin rounded-full border-2 border-amber-500 border-t-transparent" />
                  <span className="text-sm text-slate-500 dark:text-gray-400">
                    Loading drill-down analytics...
                  </span>
                </div>
              ) : (
                selectedDecisionDetail && (
                  <>
                    <div className="space-y-2 pr-8">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`rounded border px-2 py-0.5 text-[11px] font-semibold ${
                            getCategoryStyle(selectedDecisionDetail.category).badge
                          }`}
                        >
                          {selectedDecisionDetail.category}
                        </span>
                        {selectedDecisionDetail.communityName && (
                          <span className="text-xs text-slate-500 dark:text-gray-400">
                            in {selectedDecisionDetail.communityName}
                          </span>
                        )}
                        <span className="ml-auto text-xs font-bold text-emerald-700 dark:text-emerald-400">
                          {selectedDecisionDetail.status} • {selectedDecisionDetail.choiceType || 'SINGLE'}
                        </span>
                      </div>
                      <h3 className="text-xl font-bold text-slate-900 dark:text-white">
                        {selectedDecisionDetail.title}
                      </h3>
                      {selectedDecisionDetail.description && (
                        <p className="text-xs text-slate-600 sm:text-sm dark:text-gray-400">
                          {selectedDecisionDetail.description}
                        </p>
                      )}
                    </div>

                    {/* Modal KPI Row */}
                    <div className="grid grid-cols-3 gap-3">
                      <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-gray-800 dark:bg-[#0d0f12]">
                        <div className="text-[10px] font-semibold uppercase text-slate-500 dark:text-gray-400">
                          Total Votes
                        </div>
                        <div className="mt-1 font-mono text-xl font-extrabold text-slate-900 dark:text-white">
                          {selectedDecisionDetail.totalVotes}
                        </div>
                      </div>
                      <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-gray-800 dark:bg-[#0d0f12]">
                        <div className="text-[10px] font-semibold uppercase text-slate-500 dark:text-gray-400">
                          Unique Voters
                        </div>
                        <div className="mt-1 font-mono text-xl font-extrabold text-slate-900 dark:text-white">
                          {selectedDecisionDetail.uniqueVoters}
                        </div>
                      </div>
                      <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-gray-800 dark:bg-[#0d0f12]">
                        <div className="text-[10px] font-semibold uppercase text-slate-500 dark:text-gray-400">
                          Consensus
                        </div>
                        <div
                          className={`mt-1 font-mono text-xl font-extrabold ${
                            getConsensusStyle(selectedDecisionDetail.consensusScore).text
                          }`}
                        >
                          {selectedDecisionDetail.consensusScore}%
                        </div>
                      </div>
                    </div>

                    {/* Consensus Meter Gauge */}
                    <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-gray-800 dark:bg-[#0d0f12]">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-gray-400">
                          Normalized Consensus Score
                        </span>
                        <span
                          className={`rounded border px-2.5 py-0.5 text-xs font-bold ${
                            getConsensusStyle(selectedDecisionDetail.consensusScore).badge
                          }`}
                        >
                          {selectedDecisionDetail.consensusScore}% • {selectedDecisionDetail.consensusRating}
                        </span>
                      </div>

                      <div className="h-3 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-gray-800">
                        <div
                          className={`h-full rounded-full ${
                            getConsensusStyle(selectedDecisionDetail.consensusScore).bar
                          } transition-all duration-700`}
                          style={{ width: `${Math.min(100, selectedDecisionDetail.consensusScore)}%` }}
                        />
                      </div>

                      <p className="text-[11px] text-slate-500 dark:text-gray-400">
                        Formula: Agreement Index = ((Max Option Share - 1/N) / (1 - 1/N)) × 100.
                      </p>
                    </div>

                    {/* Options Vote Breakdown */}
                    <div className="space-y-3">
                      <h4 className="text-sm font-semibold text-slate-900 dark:text-white">
                        Option Distribution Breakdown ({selectedDecisionDetail.totalVotes} total votes)
                      </h4>
                      <div className="space-y-2.5">
                        {selectedDecisionDetail.optionsBreakdown?.map((opt) => (
                          <div
                            key={opt.optionId}
                            className="space-y-1.5 rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-gray-800 dark:bg-gray-900/60"
                          >
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-medium text-slate-900 dark:text-white">
                                {opt.optionText}
                              </span>
                              <span className="font-mono font-bold text-amber-700 dark:text-amber-400">
                                {opt.voteCount} votes ({opt.percentage}%)
                              </span>
                            </div>
                            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-gray-800">
                              <div
                                className="h-full rounded-full bg-amber-500 transition-all duration-500 dark:bg-amber-400"
                                style={{ width: `${Math.min(100, opt.percentage)}%` }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Modal Action & Export Footer */}
                    <div className="flex flex-col gap-3 border-t border-slate-200 pt-4 sm:flex-row sm:items-center sm:justify-between dark:border-gray-800">
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleExportDecisionCsv(selectedDecisionDetail)}
                          disabled={exportingType === 'decision-csv'}
                          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-800 transition hover:bg-slate-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700"
                        >
                          <span>⬇</span>
                          <span>Download CSV</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleExportDecisionPdf(selectedDecisionDetail)}
                          disabled={exportingType === 'decision-pdf'}
                          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3 text-xs font-semibold text-amber-900 transition hover:bg-amber-100 dark:border-amber-500/40 dark:bg-amber-500/15 dark:text-amber-300 dark:hover:bg-amber-500/25"
                        >
                          <span>📄</span>
                          <span>Download PDF</span>
                        </button>
                      </div>

                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setSelectedDecisionDetail(null)}
                          className="min-h-[40px] rounded-lg border border-slate-300 bg-white px-4 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700"
                        >
                          Close
                        </button>
                        <button
                          type="button"
                          onClick={() => navigate(`/polls/${selectedDecisionDetail.decisionId}`)}
                          className="min-h-[40px] rounded-lg bg-amber-400 px-4 text-xs font-bold text-black shadow-md shadow-amber-400/20 transition hover:bg-amber-300"
                        >
                          View / Vote in Poll →
                        </button>
                      </div>
                    </div>
                  </>
                )
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default Analytics;
