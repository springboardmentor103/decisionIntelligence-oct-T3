package com.infosys.backend;

import java.time.LocalDateTime;

import static org.assertj.core.api.Assertions.assertThat;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;
import org.springframework.transaction.annotation.Transactional;

import com.jayway.jsonpath.JsonPath;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
class ModerationIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private DecisionRepository decisionRepository;

    @Autowired
    private CommentRepository commentRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    private User admin;
    private User moderator;
    private User normalUser;
    private Decision decision;
    private String adminToken;
    private String moderatorToken;
    private String userToken;

    @BeforeEach
    void setUp() throws Exception {
        admin = createUser("admin@test.com", "ROLE_ADMIN");
        moderator = createUser("moderator@test.com", "ROLE_MODERATOR");
        normalUser = createUser("normal-moderator@test.com", null);

        decision = decisionRepository.save(new Decision(
                "Moderation Decision",
                "Description",
                LocalDateTime.now().plusDays(1),
                ChoiceType.SINGLE,
                normalUser));

        adminToken = login(admin.getEmail(), "password");
        moderatorToken = login(moderator.getEmail(), "password");
        userToken = login(normalUser.getEmail(), "password");
    }

    @Test
    void adminAndModeratorCanHideCommentButNormalUserCannot() throws Exception {
        Comment adminTarget = commentRepository.save(
                new Comment(decision, normalUser, null, "Admin target"));
        Comment moderatorTarget = commentRepository.save(
                new Comment(decision, normalUser, null, "Moderator target"));
        Comment rejectedTarget = commentRepository.save(
                new Comment(decision, normalUser, null, "Rejected target"));

        mockMvc.perform(patch("/api/admin/comments/{id}/hide", adminTarget.getId())
                        .header("Authorization", bearer(adminToken)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.hidden").value(true))
                .andExpect(jsonPath("$.content")
                        .value("This comment has been hidden by a moderator."));

        mockMvc.perform(patch("/api/admin/comments/{id}/hide", moderatorTarget.getId())
                        .header("Authorization", bearer(moderatorToken)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.hidden").value(true));

        mockMvc.perform(patch("/api/admin/comments/{id}/hide", rejectedTarget.getId())
                        .header("Authorization", bearer(userToken)))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.message")
                        .value("Administrator or moderator role required"));

        assertThat(commentRepository.findById(adminTarget.getId()).orElseThrow().isHidden()).isTrue();
        assertThat(commentRepository.findById(moderatorTarget.getId()).orElseThrow().isHidden()).isTrue();
        assertThat(commentRepository.findById(rejectedTarget.getId()).orElseThrow().isHidden()).isFalse();
    }

    @Test
    void hideMissingCommentReturns404() throws Exception {
        mockMvc.perform(patch("/api/admin/comments/{id}/hide", 999999L)
                        .header("Authorization", bearer(adminToken)))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.message").value("Comment not found"));
    }

    @Test
    void adminAndModeratorCanFlagDecisionButNormalUserCannot() throws Exception {
        mockMvc.perform(patch("/api/admin/decisions/{id}/flag", decision.getId())
                        .header("Authorization", bearer(adminToken)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(decision.getId().intValue()))
                .andExpect(jsonPath("$.flagged").value(true))
                .andExpect(jsonPath("$.message").value("Decision flagged successfully"));

        mockMvc.perform(patch("/api/admin/decisions/{id}/flag", decision.getId())
                        .header("Authorization", bearer(moderatorToken)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.flagged").value(true));

        mockMvc.perform(patch("/api/admin/decisions/{id}/flag", decision.getId())
                        .header("Authorization", bearer(userToken)))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.message")
                        .value("Administrator or moderator role required"));

        mockMvc.perform(get("/api/decisions/{id}", decision.getId())
                        .header("Authorization", bearer(userToken)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.flagged").value(true));

        assertThat(decisionRepository.findById(decision.getId()).orElseThrow().isFlagged()).isTrue();
    }

    @Test
    void flagMissingDecisionReturns404() throws Exception {
        mockMvc.perform(patch("/api/admin/decisions/{id}/flag", 999999L)
                        .header("Authorization", bearer(adminToken)))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.message").value("Decision not found"));
    }

    @Test
    void unauthenticatedModerationReturns401() throws Exception {
         mockMvc.perform(patch("/api/admin/decisions/{id}/flag", decision.getId()))
            .andExpect(status().isUnauthorized())
            .andExpect(jsonPath("$.message").value("Unauthorized"));
}

    private User createUser(String email, String role) {
        User user = new User("Moderation User", email, passwordEncoder.encode("password"));
        if (role != null) {
            user.setRole(role);
        }
        return userRepository.save(user);
    }

    private String login(String email, String password) throws Exception {
        MvcResult result = mockMvc.perform(post("/api/auth/login")
                        .contentType("application/json")
                        .content("{\"email\":\"" + email
                                + "\",\"password\":\"" + password + "\"}"))
                .andExpect(status().isOk())
                .andReturn();

        return JsonPath.read(result.getResponse().getContentAsString(), "$.token");
    }

    private String bearer(String token) {
        return "Bearer " + token;
    }
}
