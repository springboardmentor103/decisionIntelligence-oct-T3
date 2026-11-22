package com.infosys.backend;

import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.stream.Collectors;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class AnalyticsService {

    private static final List<String> STANDARD_CATEGORIES = List.of(
            "Technology", "Career", "Education", "Travel", "Finance", "Lifestyle"
    );

    private final DecisionRepository decisionRepository;
    private final VoteRepository voteRepository;
    private final UserRepository userRepository;
    private final DecisionOptionRepository optionRepository;
    private final CategoryRepository categoryRepository;

    public AnalyticsService(
            DecisionRepository decisionRepository,
            VoteRepository voteRepository,
            UserRepository userRepository,
            DecisionOptionRepository optionRepository,
            CategoryRepository categoryRepository) {
        this.decisionRepository = decisionRepository;
        this.voteRepository = voteRepository;
        this.userRepository = userRepository;
        this.optionRepository = optionRepository;
        this.categoryRepository = categoryRepository;
    }

    /**
     * Compute platform-wide analytics overview including:
     * - Total decisions, votes, users
     * - Participation rate = (distinct voters / total users) * 100
     * - Average consensus score across all active/voted decisions
     * - Daily vote velocity timeline
     * - Category engagement distribution
     * - Top active decisions leaderboard
     */
    @Transactional(readOnly = true)
    public AnalyticsOverviewDTO getPlatformOverview() {
        long totalDecisions = decisionRepository.count();
        long totalVotes = voteRepository.count();
        long totalUsers = userRepository.count();
        long distinctVoters = voteRepository.countDistinctVoters();

        double participationRate = totalUsers > 0
                ? Math.min(100.0, Math.round(((double) distinctVoters / totalUsers) * 10000.0) / 100.0)
                : 0.0;

        // Vote Velocity: group all votes by day (last 7 days window + historical)
        List<Vote> allVotes = voteRepository.findAllByOrderByVotedAtAsc();
        Map<LocalDate, Long> votesByDate = allVotes.stream()
                .filter(v -> v.getVotedAt() != null)
                .collect(Collectors.groupingBy(v -> v.getVotedAt().toLocalDate(), Collectors.counting()));

        LocalDate today = LocalDate.now();
        LocalDate startDate = today.minusDays(6); // 7-day timeline
        List<VoteVelocityDTO> voteVelocity = new ArrayList<>();
        for (LocalDate d = startDate; !d.isAfter(today); d = d.plusDays(1)) {
            voteVelocity.add(new VoteVelocityDTO(
                    d.format(DateTimeFormatter.ISO_LOCAL_DATE),
                    votesByDate.getOrDefault(d, 0L)
            ));
        }

        // Category Engagement Breakdown across the 6 standard categories + database categories
        List<Decision> allDecisions = decisionRepository.findAll();
        Set<String> categoryNames = new LinkedHashSet<>(STANDARD_CATEGORIES);
        categoryRepository.findAll().forEach(cat -> categoryNames.add(cat.getName()));

        Map<String, List<Decision>> decisionsByCategory = new HashMap<>();
        for (Decision d : allDecisions) {
            String cat = (d.getCategory() != null && d.getCategory().getName() != null)
                    ? d.getCategory().getName()
                    : (d.getCommunity() != null && d.getCommunity().getCategory() != null)
                    ? d.getCommunity().getCategory()
                    : "Other";
            decisionsByCategory.computeIfAbsent(cat, k -> new ArrayList<>()).add(d);
        }

        List<CategoryEngagementDTO> categoryBreakdown = new ArrayList<>();
        for (String catName : categoryNames) {
            List<Decision> catDecisions = decisionsByCategory.getOrDefault(catName, Collections.emptyList());
            long catDecisionCount = catDecisions.size();
            long catVoteCount = 0;
            for (Decision d : catDecisions) {
                catVoteCount += voteRepository.countByDecision_Id(d.getId());
            }

            double percentage = totalVotes > 0
                    ? Math.round(((double) catVoteCount / totalVotes) * 10000.0) / 100.0
                    : 0.0;

            categoryBreakdown.add(new CategoryEngagementDTO(catName, catDecisionCount, catVoteCount, percentage));
        }

        // Compute Decision Scores and Top Decisions
        List<TopDecisionDTO> topDecisions = new ArrayList<>();
        double consensusSum = 0.0;
        int decisionsWithVotesCount = 0;

        for (Decision d : allDecisions) {
            List<DecisionOption> options = optionRepository.findByDecisionIdOrderByIdAsc(d.getId());
            List<Long> optionVotes = new ArrayList<>();
            long decTotalVotes = 0;
            for (DecisionOption opt : options) {
                long optVotes = voteRepository.countByOption_Id(opt.getId());
                optionVotes.add(optVotes);
                decTotalVotes += optVotes;
            }

            double score = calculateConsensusScore(options.size(), optionVotes);
            String rating = getConsensusRating(score, decTotalVotes);

            if (decTotalVotes > 0) {
                consensusSum += score;
                decisionsWithVotesCount++;
            }

            String catName = d.getCategory() != null ? d.getCategory().getName() : "General";
            String createdAtStr = d.getCreatedAt() != null ? d.getCreatedAt().toString() : "";

            topDecisions.add(new TopDecisionDTO(
                    d.getId(),
                    d.getTitle(),
                    catName,
                    d.getStatus().name(),
                    d.getChoiceType() != null ? d.getChoiceType().name() : "SINGLE",
                    decTotalVotes,
                    score,
                    rating,
                    createdAtStr
            ));
        }

        // Sort Top Decisions: descending by total votes, then by consensus score
        topDecisions.sort(Comparator
                .comparingLong(TopDecisionDTO::getTotalVotes).reversed()
                .thenComparing(Comparator.comparingDouble(TopDecisionDTO::getConsensusScore).reversed())
        );

        // Limit top decisions to top 10
        List<TopDecisionDTO> limitedTopDecisions = topDecisions.stream().limit(10).toList();

        double avgConsensus = decisionsWithVotesCount > 0
                ? Math.round((consensusSum / decisionsWithVotesCount) * 100.0) / 100.0
                : 0.0;

        return new AnalyticsOverviewDTO(
                totalDecisions,
                totalVotes,
                totalUsers,
                participationRate,
                avgConsensus,
                voteVelocity,
                categoryBreakdown,
                limitedTopDecisions
        );
    }

    /**
     * Compute detailed analytics for a single decision.
     */
    @Transactional(readOnly = true)
    public DecisionAnalyticsDTO getDecisionAnalytics(Long decisionId) {
        Decision decision = decisionRepository.findById(decisionId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Decision not found"));

        List<DecisionOption> options = optionRepository.findByDecisionIdOrderByIdAsc(decisionId);
        long uniqueVoters = voteRepository.countDistinctVotersByDecision_Id(decisionId);

        List<Long> optionVotes = new ArrayList<>();
        long totalVotes = 0;
        for (DecisionOption opt : options) {
            long count = voteRepository.countByOption_Id(opt.getId());
            optionVotes.add(count);
            totalVotes += count;
        }

        double consensusScore = calculateConsensusScore(options.size(), optionVotes);
        String consensusRating = getConsensusRating(consensusScore, totalVotes);

        List<OptionAnalyticsDTO> breakdown = new ArrayList<>();
        for (int i = 0; i < options.size(); i++) {
            DecisionOption opt = options.get(i);
            long count = optionVotes.get(i);
            double percentage = totalVotes > 0
                    ? Math.round(((double) count / totalVotes) * 10000.0) / 100.0
                    : 0.0;
            breakdown.add(new OptionAnalyticsDTO(opt.getId(), opt.getOptionText(), count, percentage));
        }

        // Daily trends for this decision
        List<Vote> decVotes = voteRepository.findByDecision_IdOrderByVotedAtAsc(decisionId);
        Map<LocalDate, Long> decVotesByDate = decVotes.stream()
                .filter(v -> v.getVotedAt() != null)
                .collect(Collectors.groupingBy(v -> v.getVotedAt().toLocalDate(), Collectors.counting()));

        List<VoteVelocityDTO> dailyTrends = new ArrayList<>();
        if (!decVotesByDate.isEmpty()) {
            LocalDate minDate = decVotesByDate.keySet().stream().min(LocalDate::compareTo).get();
            LocalDate today = LocalDate.now();
            for (LocalDate d = minDate; !d.isAfter(today); d = d.plusDays(1)) {
                dailyTrends.add(new VoteVelocityDTO(
                        d.format(DateTimeFormatter.ISO_LOCAL_DATE),
                        decVotesByDate.getOrDefault(d, 0L)
                ));
            }
        }

        String catName = decision.getCategory() != null ? decision.getCategory().getName() : "General";
        String commName = decision.getCommunity() != null ? decision.getCommunity().getName() : null;

        return new DecisionAnalyticsDTO(
                decision.getId(),
                decision.getTitle(),
                decision.getDescription(),
                catName,
                commName,
                decision.getStatus().name(),
                decision.getChoiceType() != null ? decision.getChoiceType().name() : "SINGLE",
                decision.getCreatedAt() != null ? decision.getCreatedAt().toString() : null,
                decision.getDeadline() != null ? decision.getDeadline().toString() : null,
                totalVotes,
                uniqueVoters,
                consensusScore,
                consensusRating,
                breakdown,
                dailyTrends
        );
    }

    /**
     * Normalized Consensus Score Formula:
     * For N options with vote counts V_1, ..., V_N and V = sum(V_i):
     * If V == 0 or N <= 1, consensus = 0.0.
     * Let p_max = max(V_i) / V.
     * Theoretical minimum for p_max in an even tie is 1/N.
     * Normalized score = ((p_max - 1/N) / (1 - 1/N)) * 100.
     * Bounds: [0.0, 100.0].
     */
    public double calculateConsensusScore(int numberOfOptions, List<Long> optionVotes) {
        if (numberOfOptions <= 1 || optionVotes == null || optionVotes.isEmpty()) {
            return 0.0;
        }

        long totalVotes = optionVotes.stream().mapToLong(Long::longValue).sum();
        if (totalVotes == 0) {
            return 0.0;
        }

        long maxVotes = optionVotes.stream().mapToLong(Long::longValue).max().orElse(0L);
        double pMax = (double) maxVotes / totalVotes;
        double minExpected = 1.0 / numberOfOptions;

        if (pMax <= minExpected) {
            return 0.0;
        }

        double normalizedScore = ((pMax - minExpected) / (1.0 - minExpected)) * 100.0;
        normalizedScore = Math.max(0.0, Math.min(100.0, normalizedScore));
        return Math.round(normalizedScore * 100.0) / 100.0;
    }

    public String getConsensusRating(double consensusScore, long totalVotes) {
        if (totalVotes == 0) {
            return "No Votes Yet";
        }
        if (consensusScore >= 75.0) {
            return "High Consensus";
        }
        if (consensusScore >= 50.0) {
            return "Moderate Consensus";
        }
        if (consensusScore >= 25.0) {
            return "Leaning Consensus";
        }
        return "Divided / Split";
    }
}
