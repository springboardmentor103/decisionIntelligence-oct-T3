import { useEffect, useRef, useState, useCallback } from 'react';
import { fetchDecisionResults, castVote } from '../services/api';
import OptionComparison from './OptionComparison';
import ThemeToggle from './ThemeToggle';
import { getApiErrorMessage, isUnauthorizedError, toSafeArray } from '../utils/errors';

const ResultModal = ({ decisionId, isOpen, onClose, onVoteSuccess }) => {
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [votingOptionId, setVotingOptionId] = useState(null);
  const [voteMessage, setVoteMessage] = useState(null);

  const mountedRef = useRef(true);
  const requestIdRef = useRef(0);

  const loadResults = useCallback(async () => {
    if (!decisionId) return;

    const requestId = requestIdRef.current + 1;
    requestIdRef.current = requestId;

    setLoading(true);
    setError(null);

    try {
      const response = await fetchDecisionResults(decisionId);
      if (!mountedRef.current || requestId !== requestIdRef.current) return;
      setResult(response?.data && typeof response.data === 'object' ? response.data : null);
    } catch (err) {
      if (!mountedRef.current || requestId !== requestIdRef.current) return;
      if (isUnauthorizedError(err)) return;
      setError(
        getApiErrorMessage(
          err,
          'Failed to retrieve voting results. Please try again.'
        )
      );
    } finally {
      if (mountedRef.current && requestId === requestIdRef.current) {
        setLoading(false);
      }
    }
  }, [decisionId]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      requestIdRef.current += 1;
    };
  }, []);

  useEffect(() => {
    if (!isOpen || !decisionId) return;

    const run = async () => {
      setVoteMessage(null);
      await loadResults();
    };
    run();

    return () => {
      // A newer decision was opened (or the modal closed); ignore stale data.
      requestIdRef.current += 1;
    };
  }, [isOpen, decisionId, loadResults]);

  // Close on Escape key
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isOpen) onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const options = toSafeArray(result?.options);

  const handleVote = async (optionId) => {
    if (votingOptionId !== null) return;

    setVotingOptionId(optionId);
    setVoteMessage(null);

    try {
      await castVote(decisionId, [optionId]);
      await loadResults();
      if (!mountedRef.current) return;
      setVoteMessage({ type: 'success', text: 'Your vote has been recorded!' });
      if (onVoteSuccess) onVoteSuccess(decisionId);
    } catch (err) {
      if (!mountedRef.current) return;
      setVoteMessage({
        type: 'error',
        text: getApiErrorMessage(err, 'Vote could not be registered.'),
      });
    } finally {
      if (mountedRef.current) setVotingOptionId(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
      <div
        className="bg-[#13171e] border border-gray-800 rounded-2xl w-full max-w-xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-4 sm:px-6 py-4 border-b border-gray-800/80 flex flex-wrap items-center justify-between gap-2 bg-[#13171e]/90">
          <div className="flex items-center space-x-2.5">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-400 animate-pulse" />
            <h2 className="min-w-0 text-sm sm:text-base font-bold text-white tracking-tight">Voting Results & Analytics</h2>
          </div>
          <div className="flex shrink-0 items-center gap-1 sm:gap-2">
            <ThemeToggle compact />
            <button
              type="button"
              onClick={loadResults}
              disabled={loading}
              title="Refresh results"
              className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-gray-800 transition disabled:opacity-50"
            >
              🔄
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close results modal"
              className="text-gray-400 hover:text-white text-lg p-1.5 rounded-lg hover:bg-gray-800 transition leading-none"
            >
              ✕
            </button>
          </div>
        </div>

        {/* Content Body */}
        <div className="p-6 overflow-y-auto space-y-6">
          {loading && !result ? (
            <div className="py-12 flex flex-col items-center justify-center space-y-3">
              <div className="w-8 h-8 border-2 border-amber-400 border-t-transparent rounded-full animate-spin" />
              <p className="text-xs text-gray-400 font-mono">Aggregating live vote tallies...</p>
            </div>
          ) : error ? (
            <div role="alert" className="py-8 text-center space-y-3">
              <div className="text-3xl">⚠️</div>
              <p className="text-sm text-red-400">{error}</p>
              <button
                type="button"
                onClick={loadResults}
                className="px-4 py-2 bg-gray-800 hover:bg-gray-700 text-xs font-semibold rounded-lg text-white transition"
              >
                Retry
              </button>
            </div>
          ) : result ? (
            <>
              {/* Decision Summary Info */}
              <div className="bg-[#0d0f12] p-4 rounded-xl border border-gray-800/70 space-y-2">
                <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold">
                  <span className="px-2 py-0.5 rounded bg-amber-400/10 text-amber-400 border border-amber-400/20">
                    {result.category || 'General'}
                  </span>
                  <span className="text-gray-500">•</span>
                  <span className="text-gray-400">{result.communityName || 'Public'}</span>
                  <span className="text-gray-500">•</span>
                  <span className={`px-2 py-0.5 rounded font-mono ${
                    result.status === 'ACTIVE'
                      ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                      : 'bg-gray-800 text-gray-400'
                  }`}>
                    {result.status || 'ACTIVE'}
                  </span>
                </div>

                <h3 className="text-base font-bold text-white leading-snug">
                  {result.decisionTitle || 'Decision results'}
                </h3>

                {result.description && (
                  <p className="text-xs text-gray-400 leading-relaxed">
                    {result.description}
                  </p>
                )}

                {/* Metrics ribbon */}
                <div className="pt-2 border-t border-gray-800/60 grid grid-cols-2 gap-4 text-xs">
                  <div>
                    <span className="text-gray-500 block text-[10px] uppercase font-bold tracking-wider">
                      Total Votes Recorded
                    </span>
                    <span className="text-base font-extrabold text-white font-mono">
                      {Number(result.totalVotes) || 0}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-500 block text-[10px] uppercase font-bold tracking-wider">
                      Options Count
                    </span>
                    <span className="text-base font-extrabold text-white font-mono">
                      {options.length}
                    </span>
                  </div>
                </div>
              </div>

              {/* Vote feedback message */}
              {voteMessage && (
                <div
                  role={voteMessage.type === 'error' ? 'alert' : 'status'}
                  className={`p-3 rounded-lg text-xs font-medium border ${
                    voteMessage.type === 'success'
                      ? 'bg-emerald-950/40 text-emerald-300 border-emerald-800/50'
                      : 'bg-red-950/40 text-red-300 border-red-800/50'
                  }`}
                >
                  {voteMessage.text}
                </div>
              )}

              {/* Option comparison and interactive vote actions */}
              <div className="space-y-4">
                <div className="flex items-center justify-between text-xs font-bold text-gray-400 uppercase tracking-wider">
                  <span>Compare options</span>
                  <span className="text-[10px] font-normal lowercase text-gray-500">
                    Vote share and margin
                  </span>
                </div>

                {options.length === 0 ? (
                  <p className="text-xs text-gray-500 italic py-4 text-center">
                    No options configured for this decision.
                  </p>
                ) : (
                  <>
                    <OptionComparison
                      options={options}
                      totalVotes={result.totalVotes}
                    />
                    {result.status === 'ACTIVE' && (
                      <div className="flex flex-wrap gap-2">
                        {options.map((opt) => (
                          <button
                            key={opt.optionId ?? opt.id}
                            type="button"
                            onClick={() => handleVote(opt.optionId ?? opt.id)}
                            disabled={votingOptionId !== null}
                            className="text-[11px] font-semibold text-amber-300 hover:text-amber-200 border border-amber-400/20 rounded-lg px-3 py-2 hover:bg-amber-400/5 disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            Vote for {opt.optionName ?? opt.optionText ?? 'option'}
                          </button>
                        ))}
                      </div>
                    )}
                  </>
                )}
              </div>
            </>
          ) : null}
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-3 bg-[#0d0f12] border-t border-gray-800 flex items-center justify-between text-xs text-gray-400">
          <span className="text-[11px]">Calculated via live database records</span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-gray-800 hover:bg-gray-700 text-white font-medium transition text-xs"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};

export default ResultModal;
