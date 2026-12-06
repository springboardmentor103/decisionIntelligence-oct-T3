export const getChoiceType = (choiceType) =>
  choiceType === 'MULTIPLE' ? 'MULTIPLE' : 'SINGLE';

export const getVotePercentage = (voteCount, totalVotes) => {
  const votes = Number(voteCount) || 0;
  const total = Number(totalVotes) || 0;
  return total > 0 ? Math.round((votes / total) * 10000) / 100 : 0;
};

export const normalizeResults = (results) => {
  const totalVotes = Number(results?.totalVotes) || 0;

  return {
    ...results,
    totalVotes,
    options: (results?.options || []).map((option) => {
      const voteCount = Number(option.voteCount) || 0;
      return {
        ...option,
        id: option.optionId ?? option.id,
        optionText: option.optionName ?? option.optionText ?? '',
        voteCount,
        percentage: getVotePercentage(voteCount, totalVotes),
      };
    }),
  };
};

export const normalizeDecision = (decision, results, optionIds = []) => {
  const normalizedResults = normalizeResults(results);
  const resultsById = new Map(
    normalizedResults.options.map((option) => [option.id, option])
  );
  const userVoteOptionIds = Array.isArray(optionIds) ? optionIds : [];

  return {
    ...decision,
    choiceType: getChoiceType(decision.choiceType),
    hasVoted: userVoteOptionIds.length > 0,
    userVoteOptionIds,
    totalVotes: normalizedResults.totalVotes,
    results: normalizedResults,
    options: (decision.options || []).map((option) => {
      const result = resultsById.get(option.id);
      const voteCount = Number(result?.voteCount ?? option.voteCount) || 0;
      return {
        ...option,
        voteCount,
        percentage: getVotePercentage(voteCount, normalizedResults.totalVotes),
      };
    }),
  };
};
