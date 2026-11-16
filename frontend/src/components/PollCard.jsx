import { getChoiceType, getVotePercentage } from '../utils/voting';

const formatDeadline = (deadline) => {
  if (!deadline) return 'No deadline';
  const date = new Date(deadline);
  if (Number.isNaN(date.getTime())) return deadline;
  return date.toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
};

const statusClasses = {
  ACTIVE: 'bg-emerald-400/10 text-emerald-400 border-emerald-400/30',
  CLOSED: 'bg-gray-500/10 text-gray-400 border-gray-500/30',
  ARCHIVED: 'bg-gray-500/10 text-gray-400 border-gray-500/30',
};

const isPollOpen = (poll) => {
  if (!poll || poll.status !== 'ACTIVE') return false;
  if (!poll.deadline) return true;
  return new Date(poll.deadline).getTime() > Date.now();
};

/**
 * Read-only summary of a poll: title, description, deadline, status and (by
 * default) its options.
 */
const PollCard = ({ poll, showOptions = true }) => {
  if (!poll) return null;

  const isOpen = isPollOpen(poll);

  return (
    <section className="bg-[#13171e] border border-gray-800/80 rounded-2xl p-6 shadow-xl">
      <div className="flex flex-wrap items-center gap-2 text-[10px] uppercase tracking-wider font-bold">
        <span
          className={`px-2 py-1 rounded-md border ${
            statusClasses[poll.status] || statusClasses.CLOSED
          }`}
        >
          {poll.status}
        </span>
        <span className="px-2 py-1 rounded-md border border-amber-400/30 bg-amber-400/10 text-amber-400">
          {getChoiceType(poll.choiceType) === 'MULTIPLE' ? 'Multiple choice' : 'Single choice'}
        </span>
        {poll.hasVoted && (
          <span className="px-2 py-1 rounded-md border border-emerald-400/30 bg-emerald-400/10 text-emerald-400">
            ✓ You voted
          </span>
        )}
        {!isOpen && (
          <span className="px-2 py-1 rounded-md border border-red-400/30 bg-red-400/10 text-red-400">
            Voting closed
          </span>
        )}
      </div>

      <h1 className="mt-3 text-2xl font-bold text-white tracking-tight">
        {poll.title}
      </h1>

      {poll.description && (
        <p className="mt-2 text-sm text-gray-400 leading-relaxed">
          {poll.description}
        </p>
      )}

      <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-xs text-gray-500">
        <span>🗓 Deadline: {formatDeadline(poll.deadline)}</span>
        {poll.creatorName && <span>👤 Created by {poll.creatorName}</span>}
        <span>
          {getChoiceType(poll.choiceType) === 'MULTIPLE'
            ? 'Select one or more options'
            : 'Select exactly one option'}
        </span>
      </div>

      {showOptions && poll.options?.length > 0 && (
        <ul className="mt-5 space-y-2">
          {poll.options.map((option, index) => (
            <li
              key={option.id}
              className="flex items-center justify-between gap-4 bg-[#0d0f12] border border-gray-800 rounded-lg px-3 py-2 text-sm"
            >
              <span className="text-gray-200">
                <span className="text-gray-600 mr-2">{index + 1}.</span>
                {option.optionText}
              </span>
              <span className="text-xs text-gray-500 whitespace-nowrap">
                {option.voteCount} {option.voteCount === 1 ? 'vote' : 'votes'} ·{' '}
                {getVotePercentage(option.voteCount, poll.totalVotes)}%
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
};

export default PollCard;
