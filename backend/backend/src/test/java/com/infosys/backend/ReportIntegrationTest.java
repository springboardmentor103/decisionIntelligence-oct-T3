
package com.infosys.backend;

import java.time.LocalDateTime;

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
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;
import org.springframework.transaction.annotation.Transactional;

import com.jayway.jsonpath.JsonPath;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
class ReportIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private DecisionRepository decisionRepository;

    @Autowired
    private CommentRepository commentRepository;

    @Autowired
    private ReportRepository reportRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    private User reporter;
    private Decision decision;
    private Comment comment;
    private String reporterToken;

    @BeforeEach
    void setUp() throws Exception {
        reporter = userRepository.save(new User(
                "Reporter",
                "reporter@test.com",
                passwordEncoder.encode("password")));

        decision = decisionRepository.save(new Decision(
                "Reportable Decision",
                "Description",
                LocalDateTime.now().plusDays(1),
                ChoiceType.SINGLE,
                reporter));

        comment = commentRepository.save(
                new Comment(decision, reporter, null, "Reportable comment"));

        reporterToken = login(reporter.getEmail(), "password");
    }

    @Test
    void reportCommentStoresReporterTargetReasonAndPendingStatus() throws Exception {
        mockMvc.perform(post("/api/reports")
                        .header("Authorization", bearer(reporterToken))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(reportBody("COMMENT", comment.getId(), "Inappropriate language")))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.reporterId").value(reporter.getId().intValue()))
                .andExpect(jsonPath("$.targetType").value("COMMENT"))
                .andExpect(jsonPath("$.targetId").value(comment.getId().intValue()))
                .andExpect(jsonPath("$.reason").value("Inappropriate language"))
                .andExpect(jsonPath("$.status").value("PENDING"))
                .andExpect(jsonPath("$.createdAt").exists());

        org.assertj.core.api.Assertions.assertThat(reportRepository.count()).isEqualTo(1);
    }

    @Test
    void reportDecisionSucceeds() throws Exception {
        mockMvc.perform(post("/api/reports")
                        .header("Authorization", bearer(reporterToken))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(reportBody("DECISION", decision.getId(), "Misleading poll")))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.targetType").value("DECISION"))
                .andExpect(jsonPath("$.targetId").value(decision.getId().intValue()));
    }

    @Test
    void duplicateReportReturns409() throws Exception {
        mockMvc.perform(post("/api/reports")
                        .header("Authorization", bearer(reporterToken))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(reportBody("COMMENT", comment.getId(), "Spam")))
                .andExpect(status().isCreated());

        mockMvc.perform(post("/api/reports")
                        .header("Authorization", bearer(reporterToken))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(reportBody("COMMENT", comment.getId(), "Spam again")))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message")
                        .value("You have already reported this content"));
    }

    @Test
    void invalidTargetAndBlankReasonAreRejected() throws Exception {
        // Target does not exist
        mockMvc.perform(post("/api/reports")
                        .header("Authorization", bearer(reporterToken))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(reportBody("COMMENT", 999999L, "Missing")))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.message").value("Reported content not found"));

        // Target ID must be positive
        mockMvc.perform(post("/api/reports")
                        .header("Authorization", bearer(reporterToken))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(reportBody("COMMENT", 0L, "Invalid target ID")))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message")
                        .value("Target ID must be a positive number"));

        // Blank report reason
        mockMvc.perform(post("/api/reports")
                        .header("Authorization", bearer(reporterToken))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(reportBody("DECISION", decision.getId(), "   ")))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Report reason is required"));
    }

    @Test
    void unauthenticatedReportReturns401() throws Exception {
        mockMvc.perform(post("/api/reports")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(reportBody("DECISION", decision.getId(), "Spam")))
                .andExpect(status().isUnauthorized());
    }

    private String reportBody(String targetType, Long targetId, String reason) {
        return "{\"targetType\":\"" + targetType
                + "\",\"targetId\":" + targetId
                + ",\"reason\":\"" + reason + "\"}";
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

    private String bearer(String token) {
        return "Bearer " + token;
    }
}
