package com.infosys.backend;

import java.time.LocalDateTime;

import com.jayway.jsonpath.JsonPath;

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
import org.springframework.transaction.annotation.Transactional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Verifies that PUT /api/decisions/{id} enforces the same creator/ADMIN
 * authorization policy as deletion. Moderators do not automatically gain edit
 * rights, and the request body cannot be used to spoof the acting user.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
class DecisionUpdateAuthorizationIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private DecisionRepository decisionRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    private User creator;
    private User otherUser;
    private User admin;
    private User moderator;
    private Decision decision;
    private String creatorToken;
    private String otherToken;
    private String adminToken;
    private String moderatorToken;

    @BeforeEach
    void setUp() throws Exception {
        String suffix = String.valueOf(System.nanoTime());
        creator = createUser("update-creator-" + suffix + "@test.com", null);
        otherUser = createUser("update-other-" + suffix + "@test.com", null);
        admin = createUser("update-admin-" + suffix + "@test.com", "ROLE_ADMIN");
        moderator = createUser(
                "update-moderator-" + suffix + "@test.com", "ROLE_MODERATOR");

        decision = decisionRepository.save(new Decision(
                "Decision update authorization test",
                "Original description",
                LocalDateTime.now().plusDays(1),
                ChoiceType.SINGLE,
                creator));

        creatorToken = login(creator.getEmail());
        otherToken = login(otherUser.getEmail());
        adminToken = login(admin.getEmail());
        moderatorToken = login(moderator.getEmail());
    }

    @Test
    void creatorCanUpdateOwnDecision() throws Exception {
        mockMvc.perform(put("/api/decisions/{id}", decision.getId())
                        .header("Authorization", bearer(creatorToken))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(updateBody("Updated by creator")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(decision.getId().intValue()))
                .andExpect(jsonPath("$.title").value("Updated by creator"));

        Decision updated = decisionRepository.findById(decision.getId())
                .orElseThrow();
        assertThat(updated.getTitle()).isEqualTo("Updated by creator");
    }

    @Test
    void anotherUserCannotUpdateDecisionEvenWhenSpoofingCreatorId()
            throws Exception {
        String body = """
                {
                  "title": "Hijacked title",
                  "description": "Should not be applied",
                  "creatorId": %d
                }
                """.formatted(otherUser.getId());

        mockMvc.perform(put("/api/decisions/{id}", decision.getId())
                        .header("Authorization", bearer(otherToken))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.message").value(
                        "Only the poll creator or an administrator can update this poll"));

        Decision unchanged = decisionRepository.findById(decision.getId())
                .orElseThrow();
        assertThat(unchanged.getTitle())
                .isEqualTo("Decision update authorization test");
        assertThat(unchanged.getDescription()).isEqualTo("Original description");
        assertThat(unchanged.getCreator().getId()).isEqualTo(creator.getId());
    }

    @Test
    void adminCanUpdateAnyDecision() throws Exception {
        mockMvc.perform(put("/api/decisions/{id}", decision.getId())
                        .header("Authorization", bearer(adminToken))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(updateBody("Updated by admin")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title").value("Updated by admin"));

        Decision updated = decisionRepository.findById(decision.getId())
                .orElseThrow();
        assertThat(updated.getTitle()).isEqualTo("Updated by admin");
    }

    @Test
    void moderatorCannotUpdateDecisionTheyDoNotOwn() throws Exception {
        mockMvc.perform(put("/api/decisions/{id}", decision.getId())
                        .header("Authorization", bearer(moderatorToken))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(updateBody("Updated by moderator")))
                .andExpect(status().isForbidden());

        Decision unchanged = decisionRepository.findById(decision.getId())
                .orElseThrow();
        assertThat(unchanged.getTitle())
                .isEqualTo("Decision update authorization test");
    }

    @Test
    void unauthenticatedUpdateIsRejected() throws Exception {
        mockMvc.perform(put("/api/decisions/{id}", decision.getId())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(updateBody("Updated anonymously")))
                .andExpect(status().isUnauthorized());

        Decision unchanged = decisionRepository.findById(decision.getId())
                .orElseThrow();
        assertThat(unchanged.getTitle())
                .isEqualTo("Decision update authorization test");
    }

    @Test
    void updatingMissingDecisionReturns404() throws Exception {
        mockMvc.perform(put("/api/decisions/{id}", 999999L)
                        .header("Authorization", bearer(creatorToken))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(updateBody("Missing decision")))
                .andExpect(status().isNotFound());
    }

    private User createUser(String email, String role) {
        User user = new User(
                "Decision Update User",
                email,
                passwordEncoder.encode("password"));
        if (role != null) {
            user.setRole(role);
        }
        return userRepository.save(user);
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

    private String updateBody(String title) {
        return """
                {
                  "title": "%s",
                  "description": "Updated description"
                }
                """.formatted(title);
    }

    private String bearer(String token) {
        return "Bearer " + token;
    }
}
