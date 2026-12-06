package com.infosys.backend;

import java.time.LocalDateTime;

import com.jayway.jsonpath.JsonPath;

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
import org.springframework.transaction.annotation.Transactional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
class CommentIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private DecisionRepository decisionRepository;

    @Autowired
    private CommentRepository commentRepository;

    @Autowired
    private NotificationRepository notificationRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    private User author;
    private Decision decision;
    private String authorToken;

    @BeforeEach
    void setUp() throws Exception {
        author = createUser("comment-author@test.com", null);
        decision = createDecision(author);
        authorToken = login(author.getEmail(), "password");
    }

    @Test
    void createCommentAndNestedReplyReturnTreeWithTimestamps() throws Exception {
        MvcResult rootResult = mockMvc.perform(post("/api/decisions/{id}/comments", decision.getId())
                        .header("Authorization", bearer(authorToken))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"content\":\"Root comment\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.content").value("Root comment"))
                .andExpect(jsonPath("$.decisionId").value(decision.getId().intValue()))
                .andExpect(jsonPath("$.authorId").value(author.getId().intValue()))
                .andExpect(jsonPath("$.createdAt").exists())
                .andExpect(jsonPath("$.updatedAt").exists())
                .andReturn();

        Long rootId = idFrom(rootResult);

        MvcResult replyResult = mockMvc.perform(post("/api/decisions/{id}/comments", decision.getId())
                        .header("Authorization", bearer(authorToken))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"content\":\"Nested reply\",\"parentId\":" + rootId + "}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.parentId").value(rootId.intValue()))
                .andReturn();

        Long replyId = idFrom(replyResult);

        mockMvc.perform(get("/api/decisions/{id}/comments", decision.getId())
                        .header("Authorization", bearer(authorToken)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].id").value(rootId.intValue()))
                .andExpect(jsonPath("$[0].replies.length()").value(1))
                .andExpect(jsonPath("$[0].replies[0].id").value(replyId.intValue()))
                .andExpect(jsonPath("$[0].replies[0].parentId").value(rootId.intValue()));
    }

    @Test
    void blankContentForeignParentAndMissingDecisionAreRejected() throws Exception {
        mockMvc.perform(post("/api/decisions/{id}/comments", decision.getId())
                        .header("Authorization", bearer(authorToken))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"content\":\"   \"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Comment content is required"));

        Decision otherDecision = createDecision(author);
        Comment foreignComment = commentRepository.save(
                new Comment(otherDecision, author, null, "Foreign comment"));

        mockMvc.perform(post("/api/decisions/{id}/comments", decision.getId())
                        .header("Authorization", bearer(authorToken))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"content\":\"Reply\",\"parentId\":"
                                + foreignComment.getId() + "}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message")
                        .value("Parent comment does not belong to this decision"));

        mockMvc.perform(post("/api/decisions/{id}/comments", 999999L)
                        .header("Authorization", bearer(authorToken))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"content\":\"Reply\"}"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.message").value("Decision not found"));
    }

    @Test
    void deleteCommentSoftDeletesOnlyThatCommentAndPreservesReplies() throws Exception {
        Comment root = commentRepository.save(
                new Comment(decision, author, null, "Root comment"));
        Comment reply = commentRepository.save(
                new Comment(decision, author, root, "Nested reply"));

        mockMvc.perform(delete("/api/comments/{id}", root.getId())
                        .header("Authorization", bearer(authorToken)))
                .andExpect(status().isNoContent());

        mockMvc.perform(get("/api/decisions/{id}/comments", decision.getId())
                        .header("Authorization", bearer(authorToken)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].deleted").value(true))
                .andExpect(jsonPath("$[0].content")
                        .value("This comment was deleted."))
                .andExpect(jsonPath("$[0].replies.length()").value(1))
                .andExpect(jsonPath("$[0].replies[0].id")
                        .value(reply.getId().intValue()))
                .andExpect(jsonPath("$[0].replies[0].deleted").value(false))
                .andExpect(jsonPath("$[0].replies[0].content").value("Nested reply"));

        assertThat(commentRepository.findById(root.getId()).orElseThrow().isDeleted()).isTrue();
        assertThat(commentRepository.findById(reply.getId()).orElseThrow().isDeleted()).isFalse();
    }

    @Test
    void otherUserCannotDeleteCommentButModeratorCan() throws Exception {
        Comment comment = commentRepository.save(
                new Comment(decision, author, null, "Root comment"));

        User other = createUser("comment-other@test.com", null);
        String otherToken = login(other.getEmail(), "password");

        User moderator = createUser("comment-moderator@test.com", "ROLE_MODERATOR");
        String moderatorToken = login(moderator.getEmail(), "password");

        mockMvc.perform(delete("/api/comments/{id}", comment.getId())
                        .header("Authorization", bearer(otherToken)))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.message")
                        .value("You are not allowed to delete this comment"));

        mockMvc.perform(delete("/api/comments/{id}", comment.getId())
                        .header("Authorization", bearer(moderatorToken)))
                .andExpect(status().isNoContent());

        assertThat(commentRepository.findById(comment.getId()).orElseThrow().isDeleted()).isTrue();
    }

    @Test
    void unauthenticatedCommentRequestsReturn401() throws Exception {
        mockMvc.perform(get("/api/decisions/{id}/comments", decision.getId()))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(post("/api/decisions/{id}/comments", decision.getId())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"content\":\"Root comment\"}"))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(delete("/api/comments/{id}", 1L))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void commentsNotifyOwnersAndNotificationReadActionsWork() throws Exception {
        User commenter = createUser("commenter@test.com", null);
        String commenterToken = login(commenter.getEmail(), "password");

        MvcResult rootResult = mockMvc.perform(post("/api/decisions/{id}/comments", decision.getId())
                        .header("Authorization", bearer(commenterToken))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"content\":\"A new comment\"}"))
                .andExpect(status().isCreated())
                .andReturn();

        Long rootId = idFrom(rootResult);
        Notification creatorNotification = notificationRepository
                .findByUser_IdOrderByCreatedAtDesc(author.getId())
                .get(0);
        assertThat(creatorNotification.getType()).isEqualTo(NotificationType.COMMENT);

        mockMvc.perform(post("/api/decisions/{id}/comments", decision.getId())
                        .header("Authorization", bearer(authorToken))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"content\":\"A reply\",\"parentId\":" + rootId + "}"))
                .andExpect(status().isCreated());

        assertThat(notificationRepository
                .findByUser_IdOrderByCreatedAtDesc(commenter.getId()))
                .singleElement()
                .satisfies(notification ->
                        assertThat(notification.getType()).isEqualTo(NotificationType.REPLY));

        mockMvc.perform(post("/api/decisions/{id}/comments", decision.getId())
                        .header("Authorization", bearer(commenterToken))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"content\":\"Another comment\"}"))
                .andExpect(status().isCreated());

        mockMvc.perform(get("/api/notifications")
                        .header("Authorization", bearer(authorToken)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2));

        mockMvc.perform(get("/api/notifications/unread-count")
                        .header("Authorization", bearer(authorToken)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.unreadCount").value(2));

        mockMvc.perform(patch("/api/notifications/{id}/read", creatorNotification.getId())
                        .header("Authorization", bearer(authorToken)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.read").value(true));

        mockMvc.perform(patch("/api/notifications/read-all")
                        .header("Authorization", bearer(authorToken)))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/notifications/unread-count")
                        .header("Authorization", bearer(authorToken)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.unreadCount").value(0));
    }

    @Test
    void deletingDecisionWithCommentsSucceeds() throws Exception {
        commentRepository.save(new Comment(decision, author, null, "Root comment"));

        mockMvc.perform(delete("/api/decisions/{id}", decision.getId())
                        .header("Authorization", bearer(authorToken)))
                .andExpect(status().isOk());

        // Soft delete keeps the comment and decision rows for history/audit.
        assertThat(commentRepository.count()).isEqualTo(1);
        assertThat(decisionRepository.existsById(decision.getId())).isFalse();
        assertThat(jdbcTemplate.queryForObject(
                "select is_deleted from decisions where id = ?",
                Boolean.class, decision.getId())).isTrue();
    }

    private User createUser(String email, String role) {
        User user = new User("Test User", email, passwordEncoder.encode("password"));
        if (role != null) {
            user.setRole(role);
        }
        return userRepository.save(user);
    }

    private Decision createDecision(User creator) {
        return decisionRepository.save(new Decision(
                "Test Decision",
                "Test description",
                LocalDateTime.now().plusDays(1),
                ChoiceType.SINGLE,
                creator));
    }

    private String login(String email, String password) throws Exception {
        MvcResult result = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"" + email
                                + "\",\"password\":\"" + password + "\"}"))
                .andExpect(status().isOk())
                .andReturn();

        return JsonPath.read(result.getResponse().getContentAsString(), "$.token");
    }

    private Long idFrom(MvcResult result) throws Exception {
        Number id = JsonPath.read(result.getResponse().getContentAsString(), "$.id");
        return id.longValue();
    }

    private String bearer(String token) {
        return "Bearer " + token;
    }
}
