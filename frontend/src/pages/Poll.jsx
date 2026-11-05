import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { getPoll, submitVote, getResults } from '../services/api';
import PollCard from '../components/PollCard';
import VotingOptions from '../components/VotingOptions';

const isPollOpen = (poll) => {
  if (!poll || poll.status !== 'ACTIVE') return false;
  if (!poll.deadline) return true;
  return new Date(poll.deadline).getTime() > Date.now();
};

const ResultsPanel = ({ results }) => {
  if (!results) return null;

  return (
    <section className="bg-[#13171e] border border-gray-800/80 rounded-2xl p-6 shadow-xl">
      <div className="flex items-center justify-between gap-4 mb-5">
        <h2 className="text-xs font-bold uppercase tracking-wider text-gray-400">
          Results
        </h2>
        <span className="text-xs text-gray-500">
          {results.totalVotes} total {results.totalVotes === 1 ? 'vote' : 'votes'}
        </span>
      </div>

      {results.options?.length === 0 ? (
        <p className="text-sm text-gray-500">This poll has no options.</p>
      ) : (
        <div className="space-y-4">
          {results.options.map((option) => (
            <div key={option.optionId}>
              <div className="flex items-center justify-between gap-4 text-sm mb-1.5">
                <span className="text-gray-200">{option.optionText}</span>
                <span className="text-amber-400 font-semibold whitespace-nowrap">
                  {option.voteCount} ({option.percentage}%)
                </span>
              </div>
              <div className="h-2 rounded-full bg-gray-800 overflow-hidden">
                <div
                  className="h-full rounded-full bg-amber-400 transition-all duration-500"
                  style={{ width: `${Math.min(option.percentage, 100)}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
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

  const loadPoll = async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await getPoll(id);
      setPoll(data);
      if (data.hasVoted) {
        const resultResponse = await getResults(id);
        setResults(resultResponse.data);
      }
    } catch (err) {
      if (err.response?.status === 401) {
        navigate('/login');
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

    if (poll.choiceType === 'MULTIPLE') {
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
      const { data } = await submitVote(id, selected);
      setSuccess(data.message || 'Vote submitted successfully.');
      setPoll((previous) => (previous ? { ...previous, hasVoted: true } : previous));
      setSelected([]);

      const resultResponse = await getResults(id);
      setResults(resultResponse.data);
    } catch (err) {
      const status = err.response?.status;
      const message =
        err.response?.data?.message || 'Could not submit your vote. Please try again.';

      if (status === 409) {
        setError(`${message} Refresh the page to see the current results.`);
        await loadPoll();
      } else if (status === 400) {
        setError(`${message} Please check your selection and try again.`);
      } else if (status === 401) {
        navigate('/login');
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
    <div className="min-h-screen bg-[#0d0f12] text-gray-200 font-sans">
      <header className="h-16 border-b border-gray-800/80 px-6 flex items-center justify-between bg-[#0d0f12]/90 sticky top-0 z-50 backdrop-blur-md">
        <Link to="/dashboard" className="flex items-center space-x-2.5">
          <div className="w-7 h-7 rounded-lg bg-amber-400 flex items-center justify-center font-bold text-black text-sm shadow-md shadow-amber-400/20">
            ✓
          </div>
          <span className="text-lg font-bold tracking-tight text-white">
            DecisionHub
          </span>
        </Link>
        <Link
          to="/dashboard"
          className="text-xs font-semibold text-amber-400 hover:text-amber-300 transition"
        >
          ← Back to dashboard
        </Link>
      </header>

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
              <div className="p-3 rounded-lg bg-emerald-950/40 border border-emerald-800/50 text-emerald-400 text-sm">
                {success}
              </div>
            )}

            {error && (
              <div className="p-3 rounded-lg bg-red-950/40 border border-red-800/50 text-red-400 text-sm">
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

            <ResultsPanel results={results} />
          </>
        )}
      </main>
    </div>
  );
};

export default Poll;
