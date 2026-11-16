const OptionComparison = ({ options = [], totalVotes = 0 }) => {
  const safeOptions = Array.isArray(options)
    ? options.map((option) => ({
        id: option.id ?? option.optionId ?? option.optionText ?? option.optionName,
        text: option.optionText ?? option.optionName ?? '',
        votes: Number.isFinite(Number(option.voteCount))
          ? Math.max(0, Number(option.voteCount))
          : 0,
      }))
    : [];
  const parsedTotalVotes = Number(totalVotes);
  const safeTotalVotes = Number.isFinite(parsedTotalVotes)
    ? Math.max(0, parsedTotalVotes)
    : 0;
  const leadingVotes = safeOptions.reduce(
    (maximum, option) => Math.max(maximum, option.votes),
    0
  );

  if (safeOptions.length === 0) {
    return (
      <section className="bg-[#13171e] border border-white/10 rounded-2xl p-6 shadow-xl">
        <h2 className="text-xs font-bold uppercase tracking-wider text-gray-400">
          Option comparison
        </h2>
        <p className="mt-4 text-sm text-gray-500">This poll has no options.</p>
      </section>
    );
  }

  return (
    <section className="bg-[#13171e] border border-white/10 rounded-2xl p-6 shadow-xl">
      <div className="flex items-center justify-between gap-4 mb-5">
        <h2 className="text-xs font-bold uppercase tracking-wider text-gray-400">
          Option comparison
        </h2>
        <span className="text-xs text-gray-500">
          {safeTotalVotes} total {safeTotalVotes === 1 ? 'vote' : 'votes'}
        </span>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {safeOptions.map((option, index) => {
          const share =
            safeTotalVotes > 0
              ? Math.min(100, (option.votes / safeTotalVotes) * 100)
              : 0;
          const comparativeProgress =
            leadingVotes > 0 ? (option.votes / leadingVotes) * 100 : 0;
          const isLeader = leadingVotes > 0 && option.votes === leadingVotes;
          const isTied =
            isLeader && safeOptions.filter((item) => item.votes === leadingVotes).length > 1;
          const margin = leadingVotes - option.votes;

          return (
            <article
              key={option.id ?? `${option.text}-${index}`}
              className="rounded-xl border border-white/10 bg-[#0b0e14] p-4"
            >
              <div className="flex items-start justify-between gap-3">
                <h3 className="text-sm font-semibold text-gray-100 break-words">
                  {option.text}
                </h3>
                <span
                  className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-bold ${
                    isLeader
                      ? 'border-amber-400/30 bg-amber-400/10 text-amber-300'
                      : 'border-cyan-400/20 bg-cyan-400/5 text-cyan-300'
                  }`}
                >
                  {safeTotalVotes === 0
                    ? 'No votes yet'
                    : isLeader
                      ? isTied
                        ? 'Tied for lead'
                        : 'Leader'
                      : `-${margin} ${margin === 1 ? 'vote' : 'votes'}`}
                </span>
              </div>

              <div className="mt-4 flex items-baseline justify-between gap-3">
                <span className="text-xs text-gray-400">
                  {option.votes} {option.votes === 1 ? 'vote' : 'votes'}
                </span>
                <span className="font-mono text-sm font-bold text-amber-300">
                  {share.toFixed(1)}%
                </span>
              </div>

              <div
                className="mt-2 h-2 overflow-hidden rounded-full bg-white/10"
                role="progressbar"
                aria-label={`${option.text}: ${share.toFixed(1)}% of votes`}
                aria-valuenow={share}
                aria-valuemin="0"
                aria-valuemax="100"
              >
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    isLeader
                      ? 'bg-gradient-to-r from-amber-500 to-amber-300'
                      : 'bg-gradient-to-r from-cyan-600 to-cyan-400'
                  }`}
                  style={{ width: `${comparativeProgress}%` }}
                />
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
};

export default OptionComparison;
