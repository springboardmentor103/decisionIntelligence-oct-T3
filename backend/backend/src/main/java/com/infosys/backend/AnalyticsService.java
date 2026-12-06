package com.infosys.backend;

import java.time.LocalDate;
import java.time.LocalDateTime;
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

    private static final List<String> CONSENSUS_BUCKETS = List.of(
            "High Consensus",
            "Moderate Consensus",
            "Leaning Consensus",
            "Divided / Split",
            "No Votes Yet"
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
     * Default platform-wide analytics overview (7-day rolling window, unfiltered).
     */
    @Transactional(readOnly = true)
    public AnalyticsOverviewDTO getPlatformOverview() {
        return getPlatformOverview("7d", null, null, "votes");
    }

    /**
     * Compute filtered platform-wide analytics overview including:
     * - Total decisions, votes, users (scoped when category/status filters are active)
     * - Participation rate = (distinct voters / total users) * 100
     * - Average consensus score across voted decisions
     * - Daily vote velocity timeline (7d, 30d, or all-time window)
     * - Category engagement distribution
     * - Consensus health distribution
     * - Top decisions leaderboard with configurable sort order
     */
    @Transactional(readOnly = true)
    public AnalyticsOverviewDTO getPlatformOverview(String range, String category, String status, String sort) {
        String normalizedRange = normalizeRange(range);
        String normalizedCategory = normalizeFilterValue(category);
        String normalizedStatus = normalizeFilterValue(status);
        String normalizedSort = normalizeSort(sort);
        boolean hasFilter = normalizedCategory != null || normalizedStatus != null;

        long totalUsers = userRepository.count();
        List<Vote> allVotes = voteRepository.findAllByOrderByVotedAtAsc();
        List<Decision> allDecisions = decisionRepository.findAll();

        List<Decision> scopedDecisions = allDecisions.stream()
                .filter(d -> matchesCategory(d, normalizedCategory))
                .filter(d -> matchesStatus(d, normalizedStatus))
                .toList();

        Set<Long> scopedDecisionIds = scopedDecisions.stream()
                .map(Decision::getId)
                .filter(Objects::nonNull)
                .collect(Collectors.toSet());

        LocalDate today = LocalDate.now();
        LocalDate rangeStart = resolveRangeStartDate(normalizedRange, allVotes, today);

        List<Vote> velocityVotes = allVotes.stream()
                .filter(v -> v.getVotedAt() != null)
                .filter(v -> !hasFilter || (v.getDecision() != null && scopedDecisionIds.contains(v.getDecision().getId())))
                .toList();

        Map<LocalDate, Long> votesByDate = velocityVotes.stream()
                .collect(Collectors.groupingBy(v -> v.getVotedAt().toLocalDate(), Collectors.counting()));

        List<VoteVelocityDTO> voteVelocity = new ArrayList<>();
        for (LocalDate d = rangeStart; !d.isAfter(today); d = d.plusDays(1)) {
            voteVelocity.add(new VoteVelocityDTO(
                    d.format(DateTimeFormatter.ISO_LOCAL_DATE),
                    votesByDate.getOrDefault(d, 0L)
            ));
        }

        // Compute summary totals: preserve exact repository counts when unfiltered,
        // and scope dynamically when category/status filters are applied.
        long totalDecisions = hasFilter ? scopedDecisions.size() : decisionRepository.count();
        long totalVotes;
        long distinctVoters;
        if (!hasFilter) {
            totalVotes = voteRepository.count();
            distinctVoters = voteRepository.countDistinctVoters();
        } else {
            long filteredVoteSum = 0;
            for (Decision d : scopedDecisions) {
                filteredVoteSum += voteRepository.countByDecision_Id(d.getId());
            }
            totalVotes = filteredVoteSum;
            distinctVoters = velocityVotes.stream()
                    .map(Vote::getUser)
                    .filter(Objects::nonNull)
                    .map(User::getId)
                    .filter(Objects::nonNull)
                    .distinct()
                    .count();
        }

        double participationRate = totalUsers > 0
                ? Math.min(100.0, Math.round(((double) distinctVoters / totalUsers) * 10000.0) / 100.0)
                : 0.0;

        // Category Engagement Breakdown across the 6 standard categories + database categories
        Set<String> categoryNames = new LinkedHashSet<>(STANDARD_CATEGORIES);
        categoryRepository.findAll().forEach(cat -> categoryNames.add(cat.getName()));

        List<Decision> categorySourceDecisions = normalizedStatus != null
                ? allDecisions.stream().filter(d -> matchesStatus(d, normalizedStatus)).toList()
                : allDecisions;

        Map<String, List<Decision>> decisionsByCategory = new HashMap<>();
        for (Decision d : categorySourceDecisions) {
            String cat = resolveCategoryName(d);
            decisionsByCategory.computeIfAbsent(cat, k -> new ArrayList<>()).add(d);
        }

        long categoryTotalVotes = 0;
        Map<String, Long> categoryVoteTotals = new LinkedHashMap<>();
        for (String catName : categoryNames) {
            List<Decision> catDecisions = decisionsByCategory.getOrDefault(catName, Collections.emptyList());
            long catVoteCount = 0;
            for (Decision d : catDecisions) {
                catVoteCount += voteRepository.countByDecision_Id(d.getId());
            }
            categoryVoteTotals.put(catName, catVoteCount);
            categoryTotalVotes += catVoteCount;
        }

        long breakdownDenominator = !hasFilter ? totalVotes : categoryTotalVotes;
        List<CategoryEngagementDTO> categoryBreakdown = new ArrayList<>();
        for (String catName : categoryNames) {
            long catDecisionCount = decisionsByCategory.getOrDefault(catName, Collections.emptyList()).size();
            long catVoteCount = categoryVoteTotals.getOrDefault(catName, 0L);
            double percentage = breakdownDenominator > 0
                    ? Math.round(((double) catVoteCount / breakdownDenominator) * 10000.0) / 100.0
                    : 0.0;
            categoryBreakdown.add(new CategoryEngagementDTO(catName, catDecisionCount, catVoteCount, percentage));
        }

        // Compute Decision Scores, Consensus Health Distribution, and Top Decisions
        List<TopDecisionDTO> decisionEntries = new ArrayList<>();
        Map<String, Long> consensusCounts = new LinkedHashMap<>();
        for (String bucket : CONSENSUS_BUCKETS) {
            consensusCounts.put(bucket, 0L);
        }

        double consensusSum = 0.0;
        int decisionsWithVotesCount = 0;

        for (Decision d : scopedDecisions) {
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

            consensusCounts.put(rating, consensusCounts.getOrDefault(rating, 0L) + 1L);

            if (decTotalVotes > 0) {
                consensusSum += score;
                decisionsWithVotesCount++;
            }

            String catName = resolveCategoryName(d);
            String createdAtStr = d.getCreatedAt() != null ? d.getCreatedAt().toString() : "";

            decisionEntries.add(new TopDecisionDTO(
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

        Comparator<TopDecisionDTO> comparator = switch (normalizedSort) {
            case "consensus" -> Comparator
                    .comparingDouble(TopDecisionDTO::getConsensusScore).reversed()
                    .thenComparing(Comparator.comparingLong(TopDecisionDTO::getTotalVotes).reversed());
            case "divided" -> Comparator
                    .comparing((TopDecisionDTO dto) -> dto.getTotalVotes() == 0 ? 1 : 0)
                    .thenComparingDouble(TopDecisionDTO::getConsensusScore)
                    .thenComparing(Comparator.comparingLong(TopDecisionDTO::getTotalVotes).reversed());
            case "newest" -> Comparator
                    .comparing(TopDecisionDTO::getCreatedAt, Comparator.nullsLast(Comparator.reverseOrder()))
                    .thenComparing(Comparator.comparingLong(TopDecisionDTO::getId).reversed());
            default -> Comparator
                    .comparingLong(TopDecisionDTO::getTotalVotes).reversed()
                    .thenComparing(Comparator.comparingDouble(TopDecisionDTO::getConsensusScore).reversed());
        };

        decisionEntries.sort(comparator);

        List<TopDecisionDTO> limitedTopDecisions = decisionEntries.stream().limit(10).toList();

        double avgConsensus = decisionsWithVotesCount > 0
                ? Math.round((consensusSum / decisionsWithVotesCount) * 100.0) / 100.0
                : 0.0;

        long scopedCount = scopedDecisions.size();
        List<ConsensusDistributionDTO> consensusDistribution = new ArrayList<>();
        for (String bucket : CONSENSUS_BUCKETS) {
            long count = consensusCounts.getOrDefault(bucket, 0L);
            double pct = scopedCount > 0
                    ? Math.round(((double) count / scopedCount) * 10000.0) / 100.0
                    : 0.0;
            consensusDistribution.add(new ConsensusDistributionDTO(bucket, count, pct));
        }

        return new AnalyticsOverviewDTO(
                totalDecisions,
                totalVotes,
                totalUsers,
                participationRate,
                avgConsensus,
                voteVelocity,
                categoryBreakdown,
                limitedTopDecisions,
                consensusDistribution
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
     * Generate a clean CSV export of the platform analytics summary, category engagement,
     * vote velocity timeline, and top decisions leaderboard.
     */
    @Transactional(readOnly = true)
    public String exportPlatformOverviewCsv(String range, String category, String status, String sort) {
        AnalyticsOverviewDTO overview = getPlatformOverview(range, category, status, sort);
        StringBuilder csv = new StringBuilder();

        appendCsvRow(csv, "Section", "Metric / Label", "Value / Category", "Details / Votes", "Percentage / Score", "Rating / Status", "Created At");
        appendCsvRow(csv, "Metadata", "Generated At", LocalDateTime.now().toString(),
                "Range=" + normalizeRange(range),
                "Category=" + (normalizeFilterValue(category) != null ? category : "All"),
                "Status=" + (normalizeFilterValue(status) != null ? status : "All"),
                "Sort=" + normalizeSort(sort));

        appendCsvRow(csv, "Platform KPI", "Total Decisions", overview.getTotalDecisions(), "", "", "", "");
        appendCsvRow(csv, "Platform KPI", "Total Votes Cast", overview.getTotalVotes(), "", "", "", "");
        appendCsvRow(csv, "Platform KPI", "Total Registered Users", overview.getTotalUsers(), "", "", "", "");
        appendCsvRow(csv, "Platform KPI", "Participation Rate (%)", overview.getParticipationRate(), "", "", "", "");
        appendCsvRow(csv, "Platform KPI", "Average Consensus Score (%)", overview.getAverageConsensusScore(), "", "", "", "");

        for (CategoryEngagementDTO cat : overview.getCategoryBreakdown()) {
            appendCsvRow(csv, "Category Breakdown", cat.getCategory(),
                    cat.getDecisionCount() + " decisions",
                    cat.getVoteCount() + " votes",
                    cat.getPercentage() + "%", "", "");
        }

        for (VoteVelocityDTO vel : overview.getVoteVelocity()) {
            appendCsvRow(csv, "Vote Velocity", vel.getDate(), vel.getVoteCount(), "votes", "", "", "");
        }

        int rank = 1;
        for (TopDecisionDTO dec : overview.getTopDecisions()) {
            appendCsvRow(csv, "Top Decision #" + rank++,
                    dec.getTitle(),
                    dec.getCategory(),
                    dec.getTotalVotes() + " votes",
                    dec.getConsensusScore() + "%",
                    dec.getConsensusRating() + " (" + dec.getStatus() + ")",
                    dec.getCreatedAt());
        }

        return csv.toString();
    }

    /**
     * Generate a clean CSV export of a single decision's analytics summary,
     * option-by-option breakdown, and daily voting trend.
     */
    @Transactional(readOnly = true)
    public String exportDecisionAnalyticsCsv(Long decisionId) {
        DecisionAnalyticsDTO detail = getDecisionAnalytics(decisionId);
        StringBuilder csv = new StringBuilder();

        appendCsvRow(csv, "Section", "Field / Option / Date", "Value / Votes", "Percentage / Notes");
        appendCsvRow(csv, "Summary", "Decision ID", detail.getDecisionId(), "");
        appendCsvRow(csv, "Summary", "Title", detail.getTitle(), "");
        appendCsvRow(csv, "Summary", "Category", detail.getCategory(), "");
        appendCsvRow(csv, "Summary", "Community", detail.getCommunityName() != null ? detail.getCommunityName() : "Public", "");
        appendCsvRow(csv, "Summary", "Status", detail.getStatus(), detail.getChoiceType());
        appendCsvRow(csv, "Summary", "Total Votes", detail.getTotalVotes(), "");
        appendCsvRow(csv, "Summary", "Unique Voters", detail.getUniqueVoters(), "");
        appendCsvRow(csv, "Summary", "Consensus Score (%)", detail.getConsensusScore(), detail.getConsensusRating());
        appendCsvRow(csv, "Summary", "Created At", detail.getCreatedAt() != null ? detail.getCreatedAt() : "", "");
        appendCsvRow(csv, "Summary", "Deadline", detail.getDeadline() != null ? detail.getDeadline() : "", "");

        for (OptionAnalyticsDTO opt : detail.getOptionsBreakdown()) {
            appendCsvRow(csv, "Option Breakdown", opt.getOptionText(), opt.getVoteCount(), opt.getPercentage() + "%");
        }

        for (VoteVelocityDTO trend : detail.getDailyTrends()) {
            appendCsvRow(csv, "Daily Trend", trend.getDate(), trend.getVoteCount(), "votes");
        }

        return csv.toString();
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

    private String normalizeRange(String range) {
        if (range == null || range.isBlank()) {
            return "7d";
        }
        String r = range.trim().toLowerCase(Locale.ROOT);
        if ("30d".equals(r) || "all".equals(r)) {
            return r;
        }
        return "7d";
    }

    private String normalizeSort(String sort) {
        if (sort == null || sort.isBlank()) {
            return "votes";
        }
        String s = sort.trim().toLowerCase(Locale.ROOT);
        if ("consensus".equals(s) || "divided".equals(s) || "newest".equals(s)) {
            return s;
        }
        return "votes";
    }

    private String normalizeFilterValue(String value) {
        if (value == null || value.isBlank() || "all".equalsIgnoreCase(value.trim())) {
            return null;
        }
        return value.trim();
    }

    private String resolveCategoryName(Decision decision) {
        if (decision.getCategory() != null && decision.getCategory().getName() != null) {
            return decision.getCategory().getName();
        }
        if (decision.getCommunity() != null && decision.getCommunity().getCategory() != null) {
            return decision.getCommunity().getCategory();
        }
        return "General";
    }

    private boolean matchesCategory(Decision decision, String normalizedCategory) {
        if (normalizedCategory == null) {
            return true;
        }
        return resolveCategoryName(decision).equalsIgnoreCase(normalizedCategory);
    }

    private boolean matchesStatus(Decision decision, String normalizedStatus) {
        if (normalizedStatus == null) {
            return true;
        }
        return decision.getStatus() != null && decision.getStatus().name().equalsIgnoreCase(normalizedStatus);
    }

    private LocalDate resolveRangeStartDate(String normalizedRange, List<Vote> allVotes, LocalDate today) {
        if ("30d".equals(normalizedRange)) {
            return today.minusDays(29);
        }
        if ("all".equals(normalizedRange)) {
            return allVotes.stream()
                    .map(Vote::getVotedAt)
                    .filter(Objects::nonNull)
                    .map(LocalDateTime::toLocalDate)
                    .min(LocalDate::compareTo)
                    .orElse(today.minusDays(6));
        }
        return today.minusDays(6);
    }

    private void appendCsvRow(StringBuilder sb, Object... values) {
        for (int i = 0; i < values.length; i++) {
            if (i > 0) {
                sb.append(',');
            }
            sb.append(escapeCsvValue(values[i]));
        }
        sb.append('\n');
    }

    private String escapeCsvValue(Object rawValue) {
        String str = rawValue == null ? "" : String.valueOf(rawValue);
        // Prevent CSV spreadsheet formula injection while preserving plain negative numbers if needed
        if (!str.isEmpty() && (str.startsWith("=") || str.startsWith("+") || str.startsWith("@")
                || str.startsWith("\t") || str.startsWith("\r")
                || (str.startsWith("-") && !str.matches("^-\\d+(\\.\\d+)?$")))) {
            str = "'" + str;
        }
        String escaped = str.replace("\"", "\"\"");
        return "\"" + escaped + "\"";
    }
}
