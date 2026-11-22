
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

import java.util.Arrays;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class ResultServiceTests {

    @Mock
    private DecisionRepository decisionRepository;

    @Mock
    private DecisionOptionRepository optionRepository;

    @Mock
    private VoteRepository voteRepository;

    @InjectMocks
    private ResultService resultService;

    private Community mockCommunity;
    private Category mockCategory;
    private Decision mockDecision;

    @BeforeEach
    void setUp() {
        mockCommunity = new Community();
        mockCommunity.setId(1L);
        mockCommunity.setName("Technology Community");

        mockCategory = new Category();
        ReflectionTestUtils.setField(mockCategory, "id", 1L);
        mockCategory.setName("Technology");

        mockDecision = new Decision();
        ReflectionTestUtils.setField(mockDecision, "id", 1L);
        mockDecision.setTitle("Tech Stack Selection");
        mockDecision.setStatus(DecisionStatus.ACTIVE);
        mockDecision.setCommunity(mockCommunity);
        mockDecision.setCategory(mockCategory);
    }

    private DecisionOption createOption(Long id, String text) {
        DecisionOption option = new DecisionOption();
        ReflectionTestUtils.setField(option, "id", id);
        option.setOptionText(text);
        option.setDecision(mockDecision);
        return option;
    }

    @Test
    @DisplayName("100 votes: Java 50, Python 30, JavaScript 20")
    void testCase1_HundredVotesDistribution() {

        DecisionOption javaOption = createOption(101L, "Java");
        DecisionOption pythonOption = createOption(102L, "Python");
        DecisionOption jsOption = createOption(103L, "JavaScript");

        when(decisionRepository.findById(1L))
                .thenReturn(Optional.of(mockDecision));

        when(optionRepository.findByDecisionIdOrderByIdAsc(1L))
                .thenReturn(Arrays.asList(javaOption, pythonOption, jsOption));

        when(voteRepository.countDistinctVotersByDecision_Id(1L))
                .thenReturn(100L);

        when(voteRepository.countByOption_Id(101L)).thenReturn(50L);
        when(voteRepository.countByOption_Id(102L)).thenReturn(30L);
        when(voteRepository.countByOption_Id(103L)).thenReturn(20L);

        DecisionResultDTO result = resultService.getDecisionResults(1L);

        assertNotNull(result);
        assertEquals(100L, result.getTotalVotes());
        assertEquals(3, result.getOptions().size());

        assertEquals("Java", result.getOptions().get(0).getOptionName());
        assertEquals(50L, result.getOptions().get(0).getVoteCount());
        assertEquals(50.0, result.getOptions().get(0).getPercentage(), 0.01);

        assertEquals("Python", result.getOptions().get(1).getOptionName());
        assertEquals(30L, result.getOptions().get(1).getVoteCount());
        assertEquals(30.0, result.getOptions().get(1).getPercentage(), 0.01);

        assertEquals("JavaScript", result.getOptions().get(2).getOptionName());
        assertEquals(20L, result.getOptions().get(2).getVoteCount());
        assertEquals(20.0, result.getOptions().get(2).getPercentage(), 0.01);

        assertEquals("Technology Community", result.getCommunityName());
        assertEquals("Technology", result.getCategory());
    }

    @Test
    @DisplayName("10 votes: Java 7, Python 3")
    void testCase2_TenVotesDistribution() {

        DecisionOption javaOption = createOption(201L, "Java");
        DecisionOption pythonOption = createOption(202L, "Python");

        when(decisionRepository.findById(1L))
                .thenReturn(Optional.of(mockDecision));

        when(optionRepository.findByDecisionIdOrderByIdAsc(1L))
                .thenReturn(Arrays.asList(javaOption, pythonOption));

        when(voteRepository.countDistinctVotersByDecision_Id(1L))
                .thenReturn(10L);

        when(voteRepository.countByOption_Id(201L)).thenReturn(7L);
        when(voteRepository.countByOption_Id(202L)).thenReturn(3L);

        DecisionResultDTO result = resultService.getDecisionResults(1L);

        assertNotNull(result);
        assertEquals(10L, result.getTotalVotes());
        assertEquals(70.0, result.getOptions().get(0).getPercentage(), 0.01);
        assertEquals(30.0, result.getOptions().get(1).getPercentage(), 0.01);
    }

    @Test
    @DisplayName("Zero votes: all option percentages should be zero")
    void testZeroVotesDistribution() {

        DecisionOption optionA = createOption(301L, "Option A");
        DecisionOption optionB = createOption(302L, "Option B");

        when(decisionRepository.findById(1L))
                .thenReturn(Optional.of(mockDecision));

        when(optionRepository.findByDecisionIdOrderByIdAsc(1L))
                .thenReturn(Arrays.asList(optionA, optionB));

        when(voteRepository.countDistinctVotersByDecision_Id(1L))
                .thenReturn(0L);

        when(voteRepository.countByOption_Id(301L)).thenReturn(0L);
        when(voteRepository.countByOption_Id(302L)).thenReturn(0L);

        DecisionResultDTO result = resultService.getDecisionResults(1L);

        assertNotNull(result);
        assertEquals(0L, result.getTotalVotes());
        assertEquals(0.0, result.getOptions().get(0).getPercentage(), 0.001);
        assertEquals(0.0, result.getOptions().get(1).getPercentage(), 0.001);
    }

    @Test
    @DisplayName("Non-existent decision: should throw ResponseStatusException")
    void testNonExistentDecisionThrowsException() {

        when(decisionRepository.findById(999L))
                .thenReturn(Optional.empty());

        assertThrows(
                ResponseStatusException.class,
                () -> resultService.getDecisionResults(999L));
    }
}
