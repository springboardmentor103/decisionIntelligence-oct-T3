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
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

import static org.hamcrest.Matchers.allOf;
import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.options;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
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

    @Autowired
    private JwtUtils jwtUtils;

    private Decision decision;
    private String creatorToken;

    @BeforeEach
    void setUp() {
        User creator = userRepository.save(new User(
                "Analytics Admin",
                "admin@decisionhub.com",
                passwordEncoder.encode("password123")
        ));
        creatorToken = jwtUtils.generateToken(creator);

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
        mockMvc.perform(authenticatedGet("/api/analytics/overview")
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
        mockMvc.perform(authenticatedGet("/api/analytics/decisions/" + decision.getId())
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
        mockMvc.perform(authenticatedGet("/api/analytics/decisions/99999")
                        .contentType(MediaType.APPLICATION_JSON))
                .andExpect(status().isNotFound());
    }

    @Test
    @DisplayName("GET /api/analytics/overview supports range, category, status, and sort query params")
    void testGetPlatformOverview_Filtered() throws Exception {
        mockMvc.perform(authenticatedGet("/api/analytics/overview")
                        .param("range", "30d")
                        .param("category", "Technology")
                        .param("status", "ACTIVE")
                        .param("sort", "consensus")
                        .contentType(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.voteVelocity", hasSize(30)))
                .andExpect(jsonPath("$.consensusDistribution").isArray())
                .andExpect(jsonPath("$.topDecisions").isArray());
    }

    @Test
    @DisplayName("GET /api/analytics/export/csv returns downloadable CSV attachment")
    void testExportOverviewCsv() throws Exception {
        mockMvc.perform(authenticatedGet("/api/analytics/export/csv")
                        .param("range", "7d")
                        .param("category", "Technology"))
                .andExpect(status().isOk())
                .andExpect(header().string("Content-Disposition", containsString("decisionhub-analytics-report.csv")))
                .andExpect(content().contentTypeCompatibleWith("text/csv"))
                .andExpect(content().string(containsString("Platform KPI")))
                .andExpect(content().string(containsString("Framework Preference")));
    }

    @Test
    @DisplayName("GET /api/analytics/decisions/{id}/export/csv returns downloadable single decision CSV")
    void testExportDecisionCsv() throws Exception {
        mockMvc.perform(authenticatedGet(
                        "/api/analytics/decisions/" + decision.getId() + "/export/csv"))
                .andExpect(status().isOk())
                .andExpect(header().string("Content-Disposition", containsString("decision-" + decision.getId() + "-analytics-report.csv")))
                .andExpect(content().contentTypeCompatibleWith("text/csv"))
                .andExpect(content().string(containsString("Framework Preference")))
                .andExpect(content().string(containsString("React + Spring Boot")));
    }

    @Test
    @DisplayName("Analytics requires JWT while CORS permits both local frontend origins")
    void testAnalyticsAuthenticationAndCorsPreflight() throws Exception {
        mockMvc.perform(get("/api/analytics/overview")
                        .header("Origin", "http://localhost:5173"))
                .andExpect(status().isUnauthorized())
                .andExpect(header().string(
                        "Access-Control-Allow-Origin", "http://localhost:5173"));

        for (String origin : List.of("http://localhost:5173", "http://127.0.0.1:5173")) {
            for (String method : List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS")) {
                mockMvc.perform(options("/api/analytics/export/csv")
                                .header("Origin", origin)
                                .header("Access-Control-Request-Method", method)
                                .header("Access-Control-Request-Headers", "Authorization,Content-Type"))
                        .andExpect(status().isOk())
                        .andExpect(header().string("Access-Control-Allow-Origin", origin))
                        .andExpect(header().string("Access-Control-Allow-Credentials", "true"))
                        .andExpect(header().string(
                                "Access-Control-Allow-Methods", containsString(method)))
                        .andExpect(header().string(
                                "Access-Control-Allow-Headers",
                                allOf(containsString("Authorization"), containsString("Content-Type"))));
            }
        }
    }

    private MockHttpServletRequestBuilder authenticatedGet(String path) {
        return get(path).header("Authorization", "Bearer " + creatorToken);
    }
}
