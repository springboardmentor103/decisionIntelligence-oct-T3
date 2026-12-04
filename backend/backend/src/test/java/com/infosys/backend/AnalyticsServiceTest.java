package com.infosys.backend;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.Arrays;
import java.util.Collections;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
public class AnalyticsServiceTest {

    @Mock
    private DecisionRepository decisionRepository;

    @Mock
    private VoteRepository voteRepository;

    @Mock
    private UserRepository userRepository;

    @Mock
    private DecisionOptionRepository optionRepository;

    @Mock
    private CategoryRepository categoryRepository;

    @InjectMocks
    private AnalyticsService analyticsService;

    private Decision mockDecision;
    private DecisionOption optA;
    private DecisionOption optB;
    private DecisionOption optC;
    private DecisionOption optD;

    @BeforeEach
    void setUp() {
        Category techCat = new Category("Technology");
        mockDecision = new Decision();
        ReflectionTestUtils.setField(mockDecision, "id", 1L);
        mockDecision.setTitle("Choose backend framework");
        mockDecision.setDescription("Comparing backend technologies");
        mockDecision.setCategory(techCat);
        mockDecision.setStatus(DecisionStatus.ACTIVE);
        mockDecision.setChoiceType(ChoiceType.SINGLE);
        mockDecision.setCreatedAt(LocalDateTime.now().minusDays(2));

        optA = new DecisionOption(mockDecision, "Spring Boot");
        ReflectionTestUtils.setField(optA, "id", 10L);

        optB = new DecisionOption(mockDecision, "Node.js Express");
        ReflectionTestUtils.setField(optB, "id", 20L);

        optC = new DecisionOption(mockDecision, "Django");
        ReflectionTestUtils.setField(optC, "id", 30L);

        optD = new DecisionOption(mockDecision, "Go Gin");
        ReflectionTestUtils.setField(optD, "id", 40L);
    }

    @Test
    @DisplayName("Consensus: Zero votes or single option results in 0.0%")
    void testConsensusScore_ZeroVotesOrSingleOption() {
        assertEquals(0.0, analyticsService.calculateConsensusScore(0, Collections.emptyList()));
        assertEquals(0.0, analyticsService.calculateConsensusScore(1, List.of(10L)));
        assertEquals(0.0, analyticsService.calculateConsensusScore(2, List.of(0L, 0L)));
    }

    @Test
    @DisplayName("Consensus: 2-option tie (50-50) yields 0.0% consensus")
    void testConsensusScore_TwoOptionTie() {
        double score = analyticsService.calculateConsensusScore(2, List.of(50L, 50L));
        assertEquals(0.0, score);
        assertEquals("Divided / Split", analyticsService.getConsensusRating(score, 100));
    }

    @Test
    @DisplayName("Consensus: 2-option unanimous (100-0) yields 100.0% consensus")
    void testConsensusScore_TwoOptionUnanimous() {
        double score = analyticsService.calculateConsensusScore(2, List.of(100L, 0L));
        assertEquals(100.0, score);
        assertEquals("High Consensus", analyticsService.getConsensusRating(score, 100));
    }

    @Test
    @DisplayName("Consensus: 2-option 75-25 split yields 50.0% consensus")
    void testConsensusScore_TwoOptionPartial() {
        // pMax = 0.75, minExpected = 0.5. (0.75 - 0.5) / 0.5 * 100 = 50.0%
        double score = analyticsService.calculateConsensusScore(2, List.of(75L, 25L));
        assertEquals(50.0, score);
        assertEquals("Moderate Consensus", analyticsService.getConsensusRating(score, 100));
    }

    @Test
    @DisplayName("Consensus: 4-option even split (25-25-25-25) yields 0.0% consensus")
    void testConsensusScore_FourOptionTie() {
        double score = analyticsService.calculateConsensusScore(4, List.of(25L, 25L, 25L, 25L));
        assertEquals(0.0, score);
    }

    @Test
    @DisplayName("Consensus: 4-option 40-20-20-20 yields 20.0% consensus")
    void testConsensusScore_FourOptionSpread() {
        // pMax = 40/100 = 0.40. minExpected = 1/4 = 0.25. (0.40 - 0.25) / (1 - 0.25) = 0.15 / 0.75 = 0.20 -> 20.0%
        double score = analyticsService.calculateConsensusScore(4, List.of(40L, 20L, 20L, 20L));
        assertEquals(20.0, score);
        assertEquals("Divided / Split", analyticsService.getConsensusRating(score, 100));
    }

    @Test
    @DisplayName("Consensus: 4-option unanimous (100-0-0-0) yields 100.0% consensus")
    void testConsensusScore_FourOptionUnanimous() {
        double score = analyticsService.calculateConsensusScore(4, List.of(100L, 0L, 0L, 0L));
        assertEquals(100.0, score);
    }

    @Test
    @DisplayName("Platform Overview: Computes metrics, velocity, category breakdown and leaderboards correctly")
    void testGetPlatformOverview_Success() {
        when(decisionRepository.count()).thenReturn(1L);
        when(voteRepository.count()).thenReturn(100L);
        when(userRepository.count()).thenReturn(200L);
        when(voteRepository.countDistinctVoters()).thenReturn(50L);

        when(voteRepository.findAllByOrderByVotedAtAsc()).thenReturn(Collections.emptyList());
        when(decisionRepository.findAll()).thenReturn(List.of(mockDecision));
        when(categoryRepository.findAll()).thenReturn(Collections.emptyList());
        when(optionRepository.findByDecisionIdOrderByIdAsc(1L)).thenReturn(List.of(optA, optB));
        when(voteRepository.countByOption_Id(10L)).thenReturn(80L);
        when(voteRepository.countByOption_Id(20L)).thenReturn(20L);
        when(voteRepository.countByDecision_Id(1L)).thenReturn(100L);

        AnalyticsOverviewDTO overview = analyticsService.getPlatformOverview();

        assertNotNull(overview);
        assertEquals(1L, overview.getTotalDecisions());
        assertEquals(100L, overview.getTotalVotes());
        assertEquals(200L, overview.getTotalUsers());
        // Participation rate = (50 / 200) * 100 = 25.0%
        assertEquals(25.0, overview.getParticipationRate());
        // 80 vs 20 -> (0.80 - 0.5) / 0.5 = 60.0%
        assertEquals(60.0, overview.getAverageConsensusScore());

        assertFalse(overview.getVoteVelocity().isEmpty());
        assertEquals(7, overview.getVoteVelocity().size());

        assertFalse(overview.getCategoryBreakdown().isEmpty());
        CategoryEngagementDTO techCategory = overview.getCategoryBreakdown().stream()
                .filter(c -> "Technology".equalsIgnoreCase(c.getCategory()))
                .findFirst()
                .orElse(null);
        assertNotNull(techCategory);
        assertEquals(1L, techCategory.getDecisionCount());
        assertEquals(100L, techCategory.getVoteCount());
        assertEquals(100.0, techCategory.getPercentage());

        assertEquals(1, overview.getTopDecisions().size());
        TopDecisionDTO top = overview.getTopDecisions().get(0);
        assertEquals(1L, top.getId());
        assertEquals(100L, top.getTotalVotes());
        assertEquals(60.0, top.getConsensusScore());
        assertEquals("Moderate Consensus", top.getConsensusRating());
    }

    @Test
    @DisplayName("Decision Analytics: Throws 404 when decision not found")
    void testGetDecisionAnalytics_NotFound() {
        when(decisionRepository.findById(999L)).thenReturn(Optional.empty());

        ResponseStatusException ex = assertThrows(
                ResponseStatusException.class,
                () -> analyticsService.getDecisionAnalytics(999L)
        );
        assertEquals(404, ex.getStatusCode().value());
    }

    @Test
    @DisplayName("Decision Analytics: Computes detailed options breakdown, consensus and timeline")
    void testGetDecisionAnalytics_Success() {
        when(decisionRepository.findById(1L)).thenReturn(Optional.of(mockDecision));
        when(optionRepository.findByDecisionIdOrderByIdAsc(1L)).thenReturn(List.of(optA, optB));
        when(voteRepository.countDistinctVotersByDecision_Id(1L)).thenReturn(40L);
        when(voteRepository.countByOption_Id(10L)).thenReturn(30L);
        when(voteRepository.countByOption_Id(20L)).thenReturn(10L);
        when(voteRepository.findByDecision_IdOrderByVotedAtAsc(1L)).thenReturn(Collections.emptyList());

        DecisionAnalyticsDTO dto = analyticsService.getDecisionAnalytics(1L);

        assertNotNull(dto);
        assertEquals(1L, dto.getDecisionId());
        assertEquals("Choose backend framework", dto.getTitle());
        assertEquals(40L, dto.getTotalVotes());
        assertEquals(40L, dto.getUniqueVoters());
        // 30 vs 10 in 2 options -> pMax = 30/40 = 0.75 -> (0.75 - 0.5)/0.5 * 100 = 50.0%
        assertEquals(50.0, dto.getConsensusScore());
        assertEquals("Moderate Consensus", dto.getConsensusRating());

        assertEquals(2, dto.getOptionsBreakdown().size());
        OptionAnalyticsDTO opt1 = dto.getOptionsBreakdown().get(0);
        assertEquals("Spring Boot", opt1.getOptionText());
        assertEquals(30L, opt1.getVoteCount());
        assertEquals(75.0, opt1.getPercentage());

        OptionAnalyticsDTO opt2 = dto.getOptionsBreakdown().get(1);
        assertEquals("Node.js Express", opt2.getOptionText());
        assertEquals(10L, opt2.getVoteCount());
        assertEquals(25.0, opt2.getPercentage());
    }

    @Test
    @DisplayName("Platform Overview Filters: 30d window, category, status filter and consensus sort work cleanly")
    void testGetPlatformOverview_WithFiltersAndSort() {
        Decision closedCareer = new Decision();
        ReflectionTestUtils.setField(closedCareer, "id", 2L);
        closedCareer.setTitle("Remote vs Office");
        closedCareer.setCategory(new Category("Career"));
        closedCareer.setStatus(DecisionStatus.CLOSED);
        closedCareer.setChoiceType(ChoiceType.SINGLE);
        closedCareer.setCreatedAt(LocalDateTime.now().minusDays(1));

        DecisionOption careerOpt1 = new DecisionOption(closedCareer, "Remote");
        ReflectionTestUtils.setField(careerOpt1, "id", 50L);
        DecisionOption careerOpt2 = new DecisionOption(closedCareer, "Office");
        ReflectionTestUtils.setField(careerOpt2, "id", 60L);

        when(userRepository.count()).thenReturn(10L);
        when(voteRepository.findAllByOrderByVotedAtAsc()).thenReturn(Collections.emptyList());
        when(decisionRepository.findAll()).thenReturn(List.of(mockDecision, closedCareer));
        when(categoryRepository.findAll()).thenReturn(Collections.emptyList());
        when(optionRepository.findByDecisionIdOrderByIdAsc(2L)).thenReturn(List.of(careerOpt1, careerOpt2));
        when(voteRepository.countByOption_Id(50L)).thenReturn(10L);
        when(voteRepository.countByOption_Id(60L)).thenReturn(0L);
        when(voteRepository.countByDecision_Id(2L)).thenReturn(10L);

        AnalyticsOverviewDTO filtered = analyticsService.getPlatformOverview("30d", "Career", "CLOSED", "consensus");

        assertNotNull(filtered);
        assertEquals(30, filtered.getVoteVelocity().size());
        assertEquals(1L, filtered.getTotalDecisions());
        assertEquals(10L, filtered.getTotalVotes());
        assertEquals(100.0, filtered.getAverageConsensusScore());
        assertEquals(1, filtered.getTopDecisions().size());
        assertEquals("Remote vs Office", filtered.getTopDecisions().get(0).getTitle());
        assertFalse(filtered.getConsensusDistribution().isEmpty());
    }

    @Test
    @DisplayName("CSV Export: Escapes quotes/formula prefixes and includes decision breakdown")
    void testExportDecisionCsv_Success() {
        mockDecision.setTitle("=SUM(1,2), \"Quoted\" Decision");
        when(decisionRepository.findById(1L)).thenReturn(Optional.of(mockDecision));
        when(optionRepository.findByDecisionIdOrderByIdAsc(1L)).thenReturn(List.of(optA, optB));
        when(voteRepository.countDistinctVotersByDecision_Id(1L)).thenReturn(5L);
        when(voteRepository.countByOption_Id(10L)).thenReturn(4L);
        when(voteRepository.countByOption_Id(20L)).thenReturn(1L);
        when(voteRepository.findByDecision_IdOrderByVotedAtAsc(1L)).thenReturn(Collections.emptyList());

        String csv = analyticsService.exportDecisionAnalyticsCsv(1L);

        assertTrue(csv.contains("\"'=SUM(1,2), \"\"Quoted\"\" Decision\""));
        assertTrue(csv.contains("\"Option Breakdown\",\"Spring Boot\",\"4\",\"80.0%\""));
        assertTrue(csv.contains("\"Consensus Score (%)\",\"60.0\",\"Moderate Consensus\""));
    }
}
