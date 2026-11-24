package com.infosys.backend;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
class AnalyticsIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private CategoryRepository categoryRepository;

    @Autowired
    private DecisionRepository decisionRepository;

    @Autowired
    private DecisionOptionRepository optionRepository;

    @Autowired
    private VoteRepository voteRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    private Decision decision;

    @BeforeEach
    void setUp() {
        User creator = userRepository.save(new User(
                "Analytics Admin",
                "admin@decisionhub.com",
                passwordEncoder.encode("password123")
        ));

        User voter = userRepository.save(new User(
                "Active Voter",
                "voter@decisionhub.com",
                passwordEncoder.encode("password123")
        ));

        Category cat = categoryRepository.findByNameIgnoreCase("Technology")
                .orElseGet(() -> categoryRepository.save(new Category("Technology")));

        decision = new Decision(
                "Framework Preference",
                "Which fullstack framework is preferred?",
                LocalDateTime.now().plusDays(5),
                ChoiceType.SINGLE,
                creator
        );
        decision.setCategory(cat);
        decision.setStatus(DecisionStatus.ACTIVE);
        decision = decisionRepository.save(decision);

        DecisionOption opt1 = optionRepository.save(new DecisionOption(decision, "React + Spring Boot"));
        DecisionOption opt2 = optionRepository.save(new DecisionOption(decision, "Next.js + Fastify"));

        Vote vote = new Vote(decision, opt1, voter);
        voteRepository.save(vote);
    }

    @Test
    @DisplayName("GET /api/analytics/overview returns aggregated platform statistics")
    void testGetPlatformOverview() throws Exception {
        mockMvc.perform(get("/api/analytics/overview")
                        .contentType(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalDecisions").isNumber())
                .andExpect(jsonPath("$.totalVotes").isNumber())
                .andExpect(jsonPath("$.totalUsers").isNumber())
                .andExpect(jsonPath("$.participationRate").isNumber())
                .andExpect(jsonPath("$.averageConsensusScore").isNumber())
                .andExpect(jsonPath("$.voteVelocity").isArray())
                .andExpect(jsonPath("$.categoryBreakdown").isArray())
                .andExpect(jsonPath("$.topDecisions").isArray());
    }

    @Test
    @DisplayName("GET /api/analytics/decisions/{id} returns drill-down analytics for an existing decision")
    void testGetDecisionAnalytics_Success() throws Exception {
        mockMvc.perform(get("/api/analytics/decisions/" + decision.getId())
                        .contentType(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.decisionId").value(decision.getId()))
                .andExpect(jsonPath("$.title").value("Framework Preference"))
                .andExpect(jsonPath("$.totalVotes").value(1))
                .andExpect(jsonPath("$.uniqueVoters").value(1))
                .andExpect(jsonPath("$.consensusScore").isNumber())
                .andExpect(jsonPath("$.consensusRating").isString())
                .andExpect(jsonPath("$.optionsBreakdown").isArray());
    }

    @Test
    @DisplayName("GET /api/analytics/decisions/99999 returns 404 for non-existent decision")
    void testGetDecisionAnalytics_NotFound() throws Exception {
        mockMvc.perform(get("/api/analytics/decisions/99999")
                        .contentType(MediaType.APPLICATION_JSON))
                .andExpect(status().isNotFound());
    }
}
