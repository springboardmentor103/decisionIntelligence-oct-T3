import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import decisionService from '../services/decisionService';
import Navbar from '../components/Navbar';
import PollCard from '../components/PollCard';
import VotingOptions from '../components/VotingOptions';
import OptionComparison from '../components/OptionComparison';
import DiscussionSection from '../components/DiscussionSection';
import { getChoiceType, normalizeDecision } from '../utils/voting';
import { getCurrentUserId, isAdmin } from '../utils/auth';
import {
  getApiErrorMessage,
  isNotFoundError,
  isUnauthorizedError,
} from '../utils/errors';
import { clearAuthStorage, hasStoredToken } from '../utils/storage';
import { validateVoteSelection } from '../utils/validation';
import FeedbackModal from '../components/FeedbackModal';

const isPollOpen = (poll) => {
  if (!poll || poll.status !== 'ACTIVE') return false;
  if (!poll.deadline) return true;
  const deadline = new Date(poll.deadline).getTime();
  return Number.isNaN(deadline) ? false : deadline > Date.now();
};

const Poll = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [poll, setPoll] = useState(null);
  const [selected, setSelected] = useState([]);
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [selectionError, setSelectionError] = useState('');
  const [success, setSuccess] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [deleted, setDeleted] = useState(false);
  const [showFeedbackModal, setShowFeedbackModal] = useState(false);

  const mountedRef = useRef(true);
  const requestIdRef = useRef(0);

  const loadPoll = useCallback(async () => {
    const requestId = requestIdRef.current + 1;
    requestIdRef.current = requestId;

    setLoading(true);
    setError('');
    setSelectionError('');

    try {
      const decision = await decisionService.getDecisionById(id);
      const [myVote, resultData] = await Promise.all([
        decisionService.getMyVote(id),
        decisionService.getResults(id),
      ]);

      if (!mountedRef.current || requestId !== requestIdRef.current) return;

      const normalized = normalizeDecision(
        decision,
        resultData,
        myVote?.optionIds
      );
      setPoll(normalized);
      setSelected(normalized.userVoteOptionIds);
      setResults(normalized.results);
    } catch (err) {
      if (!mountedRef.current || requestId !== requestIdRef.current) return;

      if (isUnauthorizedError(err)) {
        clearAuthStorage();
        navigate('/login', { replace: true });
        return;
      }

      // A missing poll is a normal outcome, not a failure worth surfacing as a
      // raw Axios status. Other errors keep their meaningful API messages.
      if (isNotFoundError(err)) {
        setError('Poll not found.');
        return;
      }

      setError(
        getApiErrorMessage(err, 'Could not load this poll. Please try again.')
      );
    } finally {
      if (mountedRef.current && requestId === requestIdRef.current) {
        setLoading(false);
      }
    }
  }, [id, navigate]);

  useEffect(() => {
    mountedRef.current = true;

    if (!hasStoredToken()) {
      navigate('/login', { replace: true });
      return () => {
        mountedRef.current = false;
      };
    }

    const run = async () => {
      await loadPoll();
    };
    run();

    return () => {
      mountedRef.current = false;
      // Invalidate any request that is still in flight.
      requestIdRef.current += 1;
    };
  }, [loadPoll, navigate]);

  const handleToggle = (optionId) => {
    if (!poll || poll.hasVoted || !isPollOpen(poll)) return;

    if (getChoiceType(poll.choiceType) === 'MULTIPLE') {
      setSelected((previous) =>
        previous.includes(optionId)
          ? previous.filter((value) => value !== optionId)
          : [...previous, optionId]
      );
    } else {
      setSelected([optionId]);
    }

    setError('');
    setSelectionError('');
    setSuccess('');
  };

  const handleSubmit = async () => {
    if (submitting || !isPollOpen(poll)) return;

    const nextSelectionError = validateVoteSelection(selected, {
      choiceType: poll?.choiceType,
      availableOptionIds: (poll?.options || []).map((option) => option.id),
    });

    if (nextSelectionError) {
      setSelectionError(nextSelectionError);
      return;
    }

    setSubmitting(true);
    setError('');
    setSelectionError('');
    setSuccess('');

    try {
      const response = await decisionService.castVote(id, selected);
      if (!mountedRef.current) return;

      setSuccess(response?.message || 'Vote submitted successfully.');
      await loadPoll();
      if (mountedRef.current) setShowFeedbackModal(true);
    } catch (err) {
      if (!mountedRef.current) return;

      const message = getApiErrorMessage(
        err,
        'Could not submit your vote. Please try again.'
      );
      const status = err?.response?.status;

      if (status === 409) {
        await loadPoll();
        if (mountedRef.current) {
          setError(
            `${message} Your saved vote and current results have been reloaded.`
          );
        }
      } else if (status === 400) {
        setError(`${message} Please check your selection and try again.`);
      } else if (isUnauthorizedError(err)) {
        clearAuthStorage();
        navigate('/login', { replace: true });
      } else {
        setError(message);
      }
    } finally {
      if (mountedRef.current) setSubmitting(false);
    }
  };

  const open = isPollOpen(poll);
  const votingDisabled = !open || Boolean(poll?.hasVoted) || submitting;
  const currentUserId = getCurrentUserId();
  const canDelete = Boolean(poll) && (
    isAdmin() ||
    (currentUserId != null &&
      Number(currentUserId) === Number(poll.creatorId))
  );

  const handleDelete = async () => {
    if (!canDelete || deleting) return;
    const confirmed = window.confirm(
      `Delete "${poll.title}"? This will hide the poll from all users.`
    );
    if (!confirmed) return;

    setDeleting(true);
    setError('');
    try {
      await decisionService.deleteDecision(poll.id);
      if (mountedRef.current) setDeleted(true);
    } catch (err) {
      if (mountedRef.current) {
        setError(getApiErrorMessage(err, 'Unable to delete this poll.'));
      }
    } finally {
      if (mountedRef.current) setDeleting(false);
    }
  };

  return (
    <div className="app-page min-h-screen bg-[#0d0f12] text-gray-200 font-sans">
      <Navbar />

      <main className="max-w-3xl mx-auto px-6 py-8 space-y-5">
        {loading && (
          <div className="bg-[#13171e] border border-gray-800/80 rounded-2xl p-8 text-center text-sm text-gray-400">
            Loading poll…
          </div>
        )}

        {!loading && !poll && (
          <div
            role="alert"
            className="bg-[#13171e] border border-red-900/50 rounded-2xl p-8 text-center space-y-4"
          >
            <p className="text-sm text-red-400">{error || 'Poll not found.'}</p>
            <button
              type="button"
              onClick={loadPoll}
              className="px-4 py-2 rounded-lg bg-amber-400 text-black text-xs font-bold hover:bg-amber-300 transition"
            >
              Try again
            </button>
          </div>
        )}

        {!loading && poll && deleted && (
          <div role="status" className="bg-[#13171e] border border-emerald-800/50 rounded-2xl p-8 text-center space-y-4">
            <p className="text-sm text-emerald-400">✓ Poll deleted successfully.</p>
            <button
              type="button"
              onClick={() => navigate('/dashboard')}
              className="px-4 py-2 rounded-lg bg-amber-400 text-black text-xs font-bold hover:bg-amber-300 transition"
            >
              Back to Dashboard
            </button>
          </div>
        )}

        {!loading && poll && !deleted && (
          <>
            <PollCard
              poll={poll}
              showOptions={!open || Boolean(poll.hasVoted)}
            />

            {canDelete && (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleDelete}
                  disabled={deleting}
                  title="Delete Poll"
                  className="rounded-lg border border-red-900/60 bg-red-950/30 px-3 py-1.5 text-xs font-semibold text-red-400 transition hover:border-red-700 hover:text-red-300 disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  {deleting ? 'Deleting…' : '🗑 Delete Poll'}
                </button>
              </div>
            )}

            {success && (
              <div role="status" className="p-3 rounded-lg bg-emerald-950/40 border border-emerald-800/50 text-emerald-400 text-sm">
                {success}
              </div>
            )}

            {error && (
              <div role="alert" className="p-3 rounded-lg bg-red-950/40 border border-red-800/50 text-red-400 text-sm">
                {error}
              </div>
            )}

            {!poll.hasVoted && open && (
              <VotingOptions
                poll={poll}
                selected={selected}
                onToggle={handleToggle}
                disabled={votingDisabled}
              />
            )}

            {!poll.hasVoted && open && selectionError && (
              <p role="alert" className="text-xs font-medium text-red-400">
                {selectionError}
              </p>
            )}

            {!poll.hasVoted && open && (
              <button
                type="button"
                onClick={handleSubmit}
                disabled={submitting}
                className="w-full bg-amber-400 hover:bg-amber-300 text-black font-bold py-3 rounded-lg text-sm transition transform active:scale-[0.99] shadow-lg shadow-amber-400/25 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                {submitting ? 'Submitting…' : 'Submit Vote'}
              </button>
            )}

            {!open && !poll.hasVoted && (
              <div className="p-3 rounded-lg bg-gray-900 border border-gray-800 text-gray-400 text-sm">
                Voting is closed for this poll.
              </div>
            )}

            {results && (
              <OptionComparison
                options={results.options}
                totalVotes={results.totalVotes}
              />
            )}

            {poll.flagged && (
              <div role="status" className="p-3 rounded-lg bg-amber-950/40 border border-amber-800/50 text-amber-400 text-sm">
                🚩 This decision has been flagged for moderation review.
              </div>
            )}

            <DiscussionSection
              decisionId={id}
              flagged={Boolean(poll.flagged)}
              onDecisionFlagged={() =>
                setPoll((current) =>
                  current ? { ...current, flagged: true } : current
                )
              }
            />
          </>
        )}
      </main>

      {showFeedbackModal && (
        <FeedbackModal onClose={() => setShowFeedbackModal(false)} />
      )}
    </div>
  );
};

export default Poll;
