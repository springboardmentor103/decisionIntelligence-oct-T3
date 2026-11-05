const ResultProgressBar = ({
  optionName,
  voteCount = 0,
  percentage = 0,
  isLeader = false,
  totalVotes = 0,
}) => {
  // Ensure percentage is clamped between 0 and 100
  const safePercentage = Math.min(100, Math.max(0, Number(percentage) || 0));

  return (
    <div className="space-y-1.5 w-full">
      {/* Option Label & Vote Metrics */}
      <div className="flex items-center justify-between text-xs sm:text-sm">
        <div className="flex items-center space-x-2 truncate pr-2">
          <span className="font-medium text-gray-200 truncate">{optionName}</span>
          {isLeader && totalVotes > 0 && (
            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-400/20 text-amber-400 border border-amber-400/30 flex items-center space-x-1 shrink-0">
              <span>★</span>
              <span>Leading</span>
            </span>
          )}
        </div>
        <div className="flex items-center space-x-2 text-xs shrink-0">
          <span className="text-gray-400 font-mono">
            {voteCount} {voteCount === 1 ? 'vote' : 'votes'}
          </span>
          <span className={`font-bold font-mono min-w-[44px] text-right ${
            isLeader && totalVotes > 0 ? 'text-amber-400' : 'text-gray-300'
          }`}>
            {safePercentage.toFixed(1)}%
          </span>
        </div>
      </div>

      {/* Responsive Progress Bar Track */}
      <div
        className="w-full h-3 bg-gray-800/80 rounded-full overflow-hidden p-0.5 border border-gray-700/40"
        role="progressbar"
        aria-valuenow={safePercentage}
        aria-valuemin="0"
        aria-valuemax="100"
        aria-label={`${optionName}: ${safePercentage}%`}
      >
        <div
          className={`h-full rounded-full transition-all duration-700 ease-out ${
            isLeader && totalVotes > 0
              ? 'bg-gradient-to-r from-amber-500 to-amber-300 shadow-sm shadow-amber-400/30'
              : 'bg-gradient-to-r from-indigo-500/80 to-blue-400/80'
          }`}
          style={{ width: `${safePercentage}%` }}
        />
      </div>
    </div>
  );
};

export default ResultProgressBar;
