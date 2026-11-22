import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import decisionService from '../services/decisionService';
import Navbar from '../components/Navbar';
import PollCard from '../components/PollCard';
import VotingOptions from '../components/VotingOptions';
import OptionComparison from '../components/OptionComparison';
import { getChoiceType, normalizeDecision } from '../utils/voting';
import FeedbackModal from '../components/FeedbackModal';

const isPollOpen = (poll) => {
  if (!poll || poll.status !== 'ACTIVE') return false;
  if (!poll.deadline) return true;
  return new Date(poll.deadline).getTime() > Date.now();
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
  const [success, setSuccess] = useState('');
  const [showFeedbackModal, setShowFeedbackModal] = useState(false);

  const loadPoll = async () => {
    setLoading(true);
    setError('');
    try {
      const decision = await decisionService.getDecisionById(id);
      const [myVote, resultData] = await Promise.all([
        decisionService.getMyVote(id),
        decisionService.getResults(id),
      ]);
      const normalized = normalizeDecision(decision, resultData, myVote.optionIds);
      setPoll(normalized);
      setSelected(normalized.userVoteOptionIds);
      setResults(normalized.results);
    } catch (err) {
      if (err.response?.status === 401) {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        navigate('/login', { replace: true });
        return;
      }
      setError(
        err.response?.data?.message || 'Could not load this poll. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!localStorage.getItem('token')) {
      navigate('/login');
      return;
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadPoll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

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
    setSuccess('');
  };

  const handleSubmit = async () => {
    if (submitting || selected.length === 0 || !isPollOpen(poll)) return;

    setSubmitting(true);
    setError('');
    setSuccess('');

    try {
      const response = await decisionService.castVote(id, selected);
      setSuccess(response.message || 'Vote submitted successfully.');
      await loadPoll();
      setShowFeedbackModal(true);
    } catch (err) {
      const status = err.response?.status;
      const message =
        err.response?.data?.message || 'Could not submit your vote. Please try again.';

      if (status === 409) {
        await loadPoll();
        setError(`${message} Your saved vote and current results have been reloaded.`);
      } else if (status === 400) {
        setError(`${message} Please check your selection and try again.`);
      } else if (status === 401) {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        navigate('/login', { replace: true });
      } else {
        setError(message);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const open = isPollOpen(poll);
  const votingDisabled = !open || Boolean(poll?.hasVoted) || submitting;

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
          <div className="bg-[#13171e] border border-red-900/50 rounded-2xl p-8 text-center space-y-4">
            <p className="text-sm text-red-400">{error || 'Poll not found.'}</p>
            <button
              onClick={loadPoll}
              className="px-4 py-2 rounded-lg bg-amber-400 text-black text-xs font-bold hover:bg-amber-300 transition"
            >
              Try again
            </button>
          </div>
        )}

        {!loading && poll && (
          <>
            <PollCard
              poll={poll}
              showOptions={!open || Boolean(poll.hasVoted)}
            />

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

            {!poll.hasVoted && open && (
              <button
                type="button"
                onClick={handleSubmit}
                disabled={submitting || selected.length === 0}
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
          </>
        )}
      </main>
            {showFeedbackModal && (
           <FeedbackModal
               onClose={() => setShowFeedbackModal(false)}
            />
             )}
    </div>
  );
};

export default Poll;
