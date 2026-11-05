package com.infosys.backend;

import com.infosys.backend.dto.DecisionResultDTO;
import com.infosys.backend.entity.Community;
import com.infosys.backend.entity.Decision;
import com.infosys.backend.entity.Option;
import com.infosys.backend.exception.ResourceNotFoundException;
import com.infosys.backend.repository.DecisionRepository;
import com.infosys.backend.repository.OptionRepository;
import com.infosys.backend.repository.VoteRepository;
import com.infosys.backend.service.ResultService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Arrays;
import java.util.Collections;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
public class ResultServiceTests {

    @Mock
    private DecisionRepository decisionRepository;

    @Mock
    private OptionRepository optionRepository;

    @Mock
    private VoteRepository voteRepository;

    @InjectMocks
    private ResultService resultService;

    private Community mockCommunity;
    private Decision mockDecision;

    @BeforeEach
    void setUp() {
        mockCommunity = new Community();
        mockCommunity.setId(1L);
        mockCommunity.setName("Technology Community");
        mockCommunity.setCategory("Technology");

        mockDecision = new Decision();
        mockDecision.setId(1L);
        mockDecision.setTitle("Tech Stack Selection");
        mockDecision.setStatus("ACTIVE");
        mockDecision.setCommunity(mockCommunity);
    }

    @Test
    @DisplayName("Case 1: Total votes = 100 (Java: 50, Python: 30, JavaScript: 20) -> 50%, 30%, 20%")
    void testCase1_HundredVotesDistribution() {
        Option optJava = new Option(mockDecision, "Java", 50);
        optJava.setId(101L);
        Option optPython = new Option(mockDecision, "Python", 30);
        optPython.setId(102L);
        Option optJs = new Option(mockDecision, "JavaScript", 20);
        optJs.setId(103L);

        when(decisionRepository.findById(1L)).thenReturn(Optional.of(mockDecision));
        when(optionRepository.findByDecisionIdOrderByIdAsc(1L)).thenReturn(Arrays.asList(optJava, optPython, optJs));
        when(voteRepository.countVotesForOption(1L, 101L)).thenReturn(0L);
        when(voteRepository.countVotesForOption(1L, 102L)).thenReturn(0L);
        when(voteRepository.countVotesForOption(1L, 103L)).thenReturn(0L);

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
    }

    @Test
    @DisplayName("Case 2: Total votes = 10 (Java: 7, Python: 3) -> 70%, 30%")
    void testCase2_TenVotesDistribution() {
        Option optJava = new Option(mockDecision, "Java", 7);
        optJava.setId(201L);
        Option optPython = new Option(mockDecision, "Python", 3);
        optPython.setId(202L);

        when(decisionRepository.findById(1L)).thenReturn(Optional.of(mockDecision));
        when(optionRepository.findByDecisionIdOrderByIdAsc(1L)).thenReturn(Arrays.asList(optJava, optPython));
        when(voteRepository.countVotesForOption(1L, 201L)).thenReturn(0L);
        when(voteRepository.countVotesForOption(1L, 202L)).thenReturn(0L);

        DecisionResultDTO result = resultService.getDecisionResults(1L);

        assertNotNull(result);
        assertEquals(10L, result.getTotalVotes());
        assertEquals(2, result.getOptions().size());

        assertEquals("Java", result.getOptions().get(0).getOptionName());
        assertEquals(7L, result.getOptions().get(0).getVoteCount());
        assertEquals(70.0, result.getOptions().get(0).getPercentage(), 0.01);

        assertEquals("Python", result.getOptions().get(1).getOptionName());
        assertEquals(3L, result.getOptions().get(1).getVoteCount());
        assertEquals(30.0, result.getOptions().get(1).getPercentage(), 0.01);
    }

    @Test
    @DisplayName("Case 3: Total votes = 0 -> All option percentages = 0.0% and no division by zero")
    void testCase3_ZeroVotes() {
        Option opt1 = new Option(mockDecision, "Option A", 0);
        opt1.setId(301L);
        Option opt2 = new Option(mockDecision, "Option B", 0);
        opt2.setId(302L);

        when(decisionRepository.findById(1L)).thenReturn(Optional.of(mockDecision));
        when(optionRepository.findByDecisionIdOrderByIdAsc(1L)).thenReturn(Arrays.asList(opt1, opt2));
        when(voteRepository.countVotesForOption(anyLong(), anyLong())).thenReturn(0L);

        DecisionResultDTO result = resultService.getDecisionResults(1L);

        assertNotNull(result);
        assertEquals(0L, result.getTotalVotes());
        assertEquals(2, result.getOptions().size());
        assertEquals(0.0, result.getOptions().get(0).getPercentage());
        assertEquals(0.0, result.getOptions().get(1).getPercentage());
        assertEquals(0L, result.getOptions().get(0).getVoteCount());
        assertEquals(0L, result.getOptions().get(1).getVoteCount());
    }

    @Test
    @DisplayName("Case 4: Invalid decision ID -> throws ResourceNotFoundException")
    void testCase4_InvalidDecisionId() {
        when(decisionRepository.findById(999L)).thenReturn(Optional.empty());

        assertThrows(ResourceNotFoundException.class, () -> {
            resultService.getDecisionResults(999L);
        });
    }

    @Test
    @DisplayName("Case 5: Decision has no options -> returns valid empty options list")
    void testCase5_DecisionWithNoOptions() {
        when(decisionRepository.findById(1L)).thenReturn(Optional.of(mockDecision));
        when(optionRepository.findByDecisionIdOrderByIdAsc(1L)).thenReturn(Collections.emptyList());

        DecisionResultDTO result = resultService.getDecisionResults(1L);

        assertNotNull(result);
        assertEquals(0L, result.getTotalVotes());
        assertTrue(result.getOptions().isEmpty());
    }

    @Test
    @DisplayName("Edge Case: Percentage calculation rounding and precision")
    void testCalculatePercentagePrecision() {
        assertEquals(33.3, resultService.calculatePercentage(1, 3), 0.01);
        assertEquals(66.7, resultService.calculatePercentage(2, 3), 0.01);
        assertEquals(0.0, resultService.calculatePercentage(0, 0));
        assertEquals(0.0, resultService.calculatePercentage(5, 0));
        assertEquals(100.0, resultService.calculatePercentage(10, 10));
    }
}
