const DecisionCard = ({
  decision,
  onViewResults,
  onVoteOption,
  voting = false,
}) => {
  const isActive = decision.status === 'ACTIVE';
  const options = Array.isArray(decision.options) ? decision.options : [];

  return (
    <div className="bg-[#13171e] border border-gray-800/80 rounded-2xl p-5 hover:border-gray-700 transition-all duration-200 hover:shadow-xl hover:shadow-black/40 flex flex-col justify-between group">
      <div>
        {/* Header: Community & Status */}
        <div className="flex items-center justify-between mb-2.5">
          <span className="text-[11px] font-semibold text-gray-400 bg-gray-800/70 px-2.5 py-0.5 rounded-md border border-gray-700/40">
            {decision.communityName || decision.category || 'General'}
          </span>
          <span
            className={`text-[10px] font-mono px-2 py-0.5 rounded font-bold uppercase tracking-wider ${
              isActive
                ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                : 'bg-gray-800 text-gray-400 border border-gray-700'
            }`}
          >
            {decision.status}
          </span>
        </div>

        {/* Title */}
        <h3 className="text-base font-bold text-white group-hover:text-amber-400 transition-colors line-clamp-2 mb-2">
          {decision.title}
        </h3>

        {/* Description */}
        <p className="text-xs text-gray-400 line-clamp-2 leading-relaxed mb-4">
          {decision.description || 'No description provided.'}
        </p>

        {/* Options Preview */}
        <div className="space-y-1.5 mb-4">
          <div className="text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1">
            Options ({options.length})
          </div>
          {options.slice(0, 3).map((opt) => (
            <div
              key={opt.id}
              className="flex items-center justify-between p-2 rounded-lg bg-[#0d0f12] border border-gray-800/80 text-xs"
            >
              <span className="text-gray-300 font-medium truncate pr-2">
                {opt.optionText}
              </span>
              <div className="flex items-center space-x-2 shrink-0">
                <span className="text-gray-500 text-[11px] font-mono">
                  {opt.voteCount} {opt.voteCount === 1 ? 'vote' : 'votes'}
                </span>
                {isActive && onVoteOption && (
                  <button
                    type="button"
                    onClick={() => onVoteOption(decision.id, opt.id)}
                    disabled={voting}
                    className="text-[10px] px-2 py-0.5 rounded bg-amber-400/10 text-amber-400 hover:bg-amber-400 hover:text-black font-semibold transition disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {voting ? 'Voting…' : 'Vote'}
                  </button>
                )}
              </div>
            </div>
          ))}
          {options.length > 3 && (
            <span className="text-[10px] text-gray-500 italic block pl-1">
              +{options.length - 3} more options
            </span>
          )}
        </div>
      </div>

      {/* Footer: Total Votes & View Results Action */}
      <div className="pt-3 border-t border-gray-800/60 flex items-center justify-between text-xs">
        <span className="text-gray-400 font-mono text-xs">
          <strong className="text-white font-extrabold">{decision.totalVotes || 0}</strong> total votes
        </span>
        <button
          onClick={() => onViewResults(decision.id)}
          className="px-3 py-1.5 rounded-lg bg-amber-400 text-black font-bold hover:bg-amber-300 transition-colors shadow-sm shadow-amber-400/20 text-xs flex items-center space-x-1"
        >
          <span>📊</span>
          <span>View Results</span>
        </button>
      </div>
    </div>
  );
};

export default DecisionCard;
