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
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Verifies creator/ADMIN soft deletion of polls and that related records survive.
 * Deliberately NOT @Transactional so lazy relations behave as in production.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class DecisionDeletionIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private CategoryRepository categoryRepository;

    @Autowired
    private DecisionRepository decisionRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    private User creator;
    private User otherUser;
    private User admin;
    private User moderator;
    private Category category;
    private String creatorToken;
    private String otherToken;
    private String adminToken;
    private String moderatorToken;

    private final List<Long> createdDecisionIds = new ArrayList<>();
    private final List<Long> createdUserIds = new ArrayList<>();
    private Long createdCategoryId;

    @BeforeEach
    void setUp() throws Exception {
        String suffix = String.valueOf(System.nanoTime());
        creator = createUser("delete-creator-" + suffix + "@test.com", null, "Delete Creator");
        otherUser = createUser("delete-other-" + suffix + "@test.com", null, "Other User");
        admin = createUser("delete-admin-" + suffix + "@test.com", "ROLE_ADMIN", "Delete Admin");
        moderator = createUser("delete-moderator-" + suffix + "@test.com", "ROLE_MODERATOR", "Delete Moderator");
        category = categoryRepository.save(new Category("DeleteCategory-" + suffix));
        createdCategoryId = category.getId();

        creatorToken = login(creator.getEmail());
        otherToken = login(otherUser.getEmail());
        adminToken = login(admin.getEmail());
        moderatorToken = login(moderator.getEmail());
    }

    @AfterEach
    void tearDown() {
        for (Long id : createdDecisionIds) {
            jdbcTemplate.update("update comments set parent_comment_id = null where decision_id = ?", id);
            jdbcTemplate.update("delete from votes where decision_id = ?", id);
            jdbcTemplate.update("delete from comments where decision_id = ?", id);
            jdbcTemplate.update("delete from options where decision_id = ?", id);
            jdbcTemplate.update("delete from decisions where id = ?", id);
        }
        for (Long id : createdUserIds) {
            userRepository.deleteById(id);
        }
        if (createdCategoryId != null) {
            categoryRepository.deleteById(createdCategoryId);
        }
    }

    @Test
    void creatorCanDeleteOwnPollAndRelatedRecordsArePreserved() throws Exception {
        Long id = createPoll(creatorToken, "Creator Delete Poll");
        addVoteAndComment(id, creatorToken);

        mockMvc.perform(delete("/api/decisions/{id}", id)
                        .header("Authorization", bearer(creatorToken)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.message").value("Poll deleted successfully"));

        assertThat(jdbcTemplate.queryForObject(
                "select is_deleted from decisions where id = ?",
                Boolean.class, id)).isTrue();
        assertThat(jdbcTemplate.queryForObject(
                "select count(*) from options where decision_id = ?",
                Integer.class, id)).isEqualTo(2);
        assertThat(jdbcTemplate.queryForObject(
                "select count(*) from comments where decision_id = ?",
                Integer.class, id)).isEqualTo(1);
        assertThat(jdbcTemplate.queryForObject(
                "select count(*) from votes where decision_id = ?",
                Integer.class, id)).isEqualTo(1);
        assertThat(decisionRepository.findById(id)).isEmpty();

        assertThat(dashboardIds(creatorToken)).doesNotContain(id);
        mockMvc.perform(get("/api/decisions/{id}", id)
                        .header("Authorization", bearer(creatorToken)))
                .andExpect(status().isNotFound());
        mockMvc.perform(get("/api/polls/{id}", id)
                        .header("Authorization", bearer(creatorToken)))
                .andExpect(status().isNotFound());
    }

    @Test
    void anotherNormalUserCannotDeletePoll() throws Exception {
        Long id = createPoll(creatorToken, "Protected Poll");

        mockMvc.perform(delete("/api/decisions/{id}", id)
                        .header("Authorization", bearer(otherToken)))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.message").value(
                        "Only the poll creator or an administrator can delete this poll"));

        assertThat(jdbcTemplate.queryForObject(
                "select is_deleted from decisions where id = ?",
                Boolean.class, id)).isFalse();
        assertThat(dashboardIds(creatorToken)).contains(id);
    }

    @Test
    void moderatorWhoIsNotCreatorCannotDeletePoll() throws Exception {
        Long id = createPoll(creatorToken, "Moderator Cannot Delete");

        mockMvc.perform(delete("/api/decisions/{id}", id)
                        .header("Authorization", bearer(moderatorToken)))
                .andExpect(status().isForbidden());

        assertThat(jdbcTemplate.queryForObject(
                "select is_deleted from decisions where id = ?",
                Boolean.class, id)).isFalse();
    }

    @Test
    void adminCanDeleteAnyPoll() throws Exception {
        Long id = createPoll(creatorToken, "Admin Delete Poll");

        mockMvc.perform(delete("/api/decisions/{id}", id)
                        .header("Authorization", bearer(adminToken)))
                .andExpect(status().isOk());

        assertThat(dashboardIds(creatorToken)).doesNotContain(id);
    }

    @Test
    void unauthenticatedDeleteIsRejected() throws Exception {
        Long id = createPoll(creatorToken, "Unauthenticated Delete Poll");

        mockMvc.perform(delete("/api/decisions/{id}", id))
                .andExpect(status().isUnauthorized());

        assertThat(dashboardIds(creatorToken)).contains(id);
    }

    @Test
    void deletingMissingPollReturns404() throws Exception {
        mockMvc.perform(delete("/api/decisions/{id}", 999999L)
                        .header("Authorization", bearer(creatorToken)))
                .andExpect(status().isNotFound());
    }

    private User createUser(String email, String role, String name) {
        User user = new User(name, email, passwordEncoder.encode("password"));
        if (role != null) {
            user.setRole(role);
        }
        User saved = userRepository.save(user);
        createdUserIds.add(saved.getId());
        return saved;
    }

    private String login(String email) throws Exception {
        MvcResult result = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email":"%s","password":"password"}
                                """.formatted(email)))
                .andExpect(status().isOk())
                .andReturn();
        return JsonPath.read(result.getResponse().getContentAsString(), "$.token");
    }

    private Long createPoll(String token, String title) throws Exception {
        MvcResult result = mockMvc.perform(post("/api/decisions")
                        .header("Authorization", bearer(token))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "title": "%s",
                                  "description": "Poll deletion integration test",
                                  "communityId": null,
                                  "category": "%s",
                                  "visibility": "PUBLIC",
                                  "choiceType": "SINGLE",
                                  "deadline": null,
                                  "options": [{"optionText":"Yes"},{"optionText":"No"}]
                                }
                                """.formatted(title, category.getName())))
                .andExpect(status().isOk())
                .andReturn();
        Long id = ((Number) JsonPath.read(
                result.getResponse().getContentAsString(), "$.id")).longValue();
        createdDecisionIds.add(id);
        return id;
    }

    private void addVoteAndComment(Long decisionId, String token) throws Exception {
        Long optionId = ((Number) JsonPath.read(
                optionJson(decisionId, token), "$.options[0].id")).longValue();

        mockMvc.perform(post("/api/decisions/{id}/vote", decisionId)
                        .header("Authorization", bearer(token))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"optionIds\":[" + optionId + "]}"))
                .andExpect(status().isOk());

        mockMvc.perform(post("/api/decisions/{id}/comments", decisionId)
                        .header("Authorization", bearer(token))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"content\":\"Comment that must survive poll deletion\"}"))
                .andExpect(status().isCreated());
    }

    private String optionJson(Long decisionId, String token) throws Exception {
        return mockMvc.perform(get("/api/decisions/{id}", decisionId)
                        .header("Authorization", bearer(token)))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
    }

    private List<Long> dashboardIds(String token) throws Exception {
        String json = mockMvc.perform(get("/api/decisions")
                        .header("Authorization", bearer(token)))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();

        return JsonPath.<List<Map<String, Object>>>read(json, "$").stream()
                .map(item -> ((Number) item.get("id")).longValue())
                .toList();
    }

    private String bearer(String jwt) {
        return "Bearer " + jwt;
    }
}
