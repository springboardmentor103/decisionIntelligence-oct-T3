package com.infosys.backend;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;

import com.jayway.jsonpath.JsonPath;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Exercises the real create -> persist -> Dashboard retrieval flow.
 * Deliberately NOT @Transactional: the lazy @ManyToOne fields in
 * DecisionResponse must be initializable outside a test-managed transaction.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class DecisionDashboardIntegrationTest {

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
    private PasswordEncoder passwordEncoder;

    private User creator;
    private Category category;
    private String token;
    private final List<Long> createdDecisionIds = new ArrayList<>();

    @BeforeEach
    void setUp() throws Exception {
        String suffix = String.valueOf(System.nanoTime());
        creator = userRepository.save(new User(
                "Dashboard Creator",
                "dashboard-" + suffix + "@test.com",
                passwordEncoder.encode("password")));
        category = categoryRepository.save(new Category("DashCategory-" + suffix));

        MvcResult login = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email":"%s","password":"password"}
                                """.formatted(creator.getEmail())))
                .andExpect(status().isOk())
                .andReturn();
        token = JsonPath.read(login.getResponse().getContentAsString(), "$.token");
    }

    @AfterEach
    void tearDown() {
        for (Long decisionId : createdDecisionIds) {
            optionRepository.deleteAll(optionRepository.findByDecisionIdOrderByIdAsc(decisionId));
            decisionRepository.deleteById(decisionId);
        }
        userRepository.deleteById(creator.getId());
        categoryRepository.deleteById(category.getId());
    }

    @Test
    void createdSingleChoicePollIsReturnedByDashboardEndpoint() throws Exception {
        Long id = createPoll("SINGLE", "Dashboard Poll");

        String dashboardJson = mockMvc.perform(get("/api/decisions")
                        .header("Authorization", bearer(token)))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();

        List<Map<String, Object>> dashboard = JsonPath.read(dashboardJson, "$");
        Map<String, Object> created = dashboard.stream()
                .filter(item -> id.equals(((Number) item.get("id")).longValue()))
                .findFirst()
                .orElseThrow(() -> new AssertionError("Created poll missing from dashboard response"));

        assertThat(created.get("title")).isEqualTo("Dashboard Poll");
        assertThat(created.get("category")).isEqualTo(category.getName());
        assertThat(created.get("creatorName")).isEqualTo("Dashboard Creator");
        assertThat(created.get("status")).isEqualTo("ACTIVE");
        assertThat((List<?>) created.get("options")).hasSize(2);

        mockMvc.perform(get("/api/decisions/{id}", id)
                        .header("Authorization", bearer(token)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title").value("Dashboard Poll"))
                .andExpect(jsonPath("$.options.length()").value(2));
    }

    @Test
    void createdMultipleChoicePollIsReturnedByDashboardEndpoint() throws Exception {
        Long id = createPoll("MULTIPLE", "Multi Choice Dashboard Poll");

        mockMvc.perform(get("/api/decisions")
                        .header("Authorization", bearer(token)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[?(@.id == " + id + ")].choiceType", "MULTIPLE").exists());
    }

    @Test
    void unauthenticatedCreationAndDashboardAccessAreRejected() throws Exception {
        String body = createPollBody("SINGLE", "Unauthorized Poll");

        mockMvc.perform(post("/api/decisions")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(get("/api/decisions"))
                .andExpect(status().isUnauthorized());
    }

    private Long createPoll(String choiceType, String title) throws Exception {
        MvcResult result = mockMvc.perform(post("/api/decisions")
                        .header("Authorization", bearer(token))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(createPollBody(choiceType, title)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title").value(title))
                .andExpect(jsonPath("$.status").value("ACTIVE"))
                .andExpect(jsonPath("$.options.length()").value(2))
                .andReturn();

        Long id = ((Number) JsonPath.read(result.getResponse().getContentAsString(), "$.id")).longValue();
        createdDecisionIds.add(id);
        return id;
    }

    private String createPollBody(String choiceType, String title) {
        return """
                {
                  "title": "%s",
                  "description": "Created by the Dashboard integration test",
                  "communityId": null,
                  "category": "%s",
                  "visibility": "PUBLIC",
                  "choiceType": "%s",
                  "deadline": null,
                  "options": [{"optionText":"Option A"},{"optionText":"Option B"}]
                }
                """.formatted(title, category.getName(), choiceType);
    }

    private String bearer(String jwt) {
        return "Bearer " + jwt;
    }
}
