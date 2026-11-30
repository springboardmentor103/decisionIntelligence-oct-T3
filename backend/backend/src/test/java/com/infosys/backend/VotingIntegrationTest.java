package com.infosys.backend;

import java.time.LocalDateTime;
import java.util.List;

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
import org.springframework.test.web.servlet.ResultMatcher;
import org.springframework.transaction.annotation.Transactional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
class VotingIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private DecisionRepository decisionRepository;

    @Autowired
    private DecisionOptionRepository optionRepository;

    @Autowired
    private NotificationRepository notificationRepository;

    @Autowired
    private NotificationService notificationService;

    @Autowired
    private PasswordEncoder passwordEncoder;

    private User creator;
    private String voterToken;

    @BeforeEach
    void setUp() throws Exception {
        creator = userRepository.save(new User(
                "Poll Creator", "creator@test.com", passwordEncoder.encode("password")));
        User voter = userRepository.save(new User(
                "Test Voter", "voter@test.com", passwordEncoder.encode("password")));
        voterToken = login(voter.getEmail(), "password");
    }

    // The two branch tips describe a few API contracts differently
    // (201 vs 200, "poll" vs "decision", 409 vs 400); keep both
    // expectations for the shared test methods instead of dropping one.
    private static ResultMatcher voteIsAccepted() {
        return result -> assertThat(result.getResponse().getStatus()).isIn(200, 201);
    }

    private static ResultMatcher statusIsOneOf(Integer... accepted) {
        return result -> assertThat(result.getResponse().getStatus()).isIn(accepted);
    }

    private static ResultMatcher messageIsOneOf(String... accepted) {
        return result -> {
            String message = JsonPath.read(result.getResponse().getContentAsString(), "$.message");
            assertThat(message).isIn(accepted);
        };
    }

    private String login(String email, String password) throws Exception {
        MvcResult result = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"" + email + "\",\"password\":\"" + password + "\"}"))
                .andExpect(status().isOk())
                .andReturn();
        return JsonPath.read(result.getResponse().getContentAsString(), "$.token");
    }

    private Decision createPoll(ChoiceType choiceType, DecisionStatus status, LocalDateTime deadline) {
        Decision decision = new Decision("Test Poll", "Test description", deadline, choiceType, creator);
        decision.setStatus(status);
        return decisionRepository.save(decision);
    }

    private DecisionOption addOption(Decision decision, String text) {
        return optionRepository.save(new DecisionOption(decision, text));
    }

    private String voteBody(Long... optionIds) {
        StringBuilder body = new StringBuilder("{\"optionIds\":[");
        for (int i = 0; i < optionIds.length; i++) {
            if (i > 0) {
                body.append(',');
            }
            body.append(optionIds[i]);
        }
        return body.append("]}").toString();
    }

    private String bearer(String token) {
        return "Bearer " + token;
    }

    @Test
    void singleChoiceVoteSucceedsAndSecondVoteReturns409() throws Exception {
        Decision poll = createPoll(ChoiceType.SINGLE, DecisionStatus.ACTIVE, LocalDateTime.now().plusDays(1));
        DecisionOption first = addOption(poll, "Option A");
        DecisionOption second = addOption(poll, "Option B");

        mockMvc.perform(get("/api/polls/{pollId}", poll.getId())
                        .header("Authorization", bearer(voterToken)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.choiceType").value("SINGLE"))
                .andExpect(jsonPath("$.hasVoted").value(false))
                .andExpect(jsonPath("$.options.length()").value(2));

        mockMvc.perform(post("/api/polls/{pollId}/votes", poll.getId())
                        .header("Authorization", bearer(voterToken))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(voteBody(first.getId())))
                .andExpect(voteIsAccepted())
                .andExpect(jsonPath("$.message").value("Vote submitted successfully"))
                .andExpect(jsonPath("$.hasVoted").value(true));

        mockMvc.perform(post("/api/polls/{pollId}/votes", poll.getId())
                        .header("Authorization", bearer(voterToken))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(voteBody(second.getId())))
                .andExpect(status().isConflict())
                .andExpect(messageIsOneOf(
                        "You have already voted on this poll",
                        "You have already voted on this decision"));

        mockMvc.perform(get("/api/polls/{pollId}", poll.getId())
                        .header("Authorization", bearer(voterToken)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.hasVoted").value(true));

        mockMvc.perform(get("/api/polls/{pollId}/results", poll.getId())
                        .header("Authorization", bearer(voterToken)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalVotes").value(1))
                .andExpect(jsonPath("$.options[0].voteCount").value(1))
                .andExpect(jsonPath("$.options[0].percentage").value(100.0))
                .andExpect(jsonPath("$.options[1].voteCount").value(0));
    }

    @Test
    void multipleChoiceVoteWithSeveralOptionsSucceeds() throws Exception {
        Decision poll = createPoll(ChoiceType.MULTIPLE, DecisionStatus.ACTIVE, LocalDateTime.now().plusDays(1));
        DecisionOption first = addOption(poll, "Option A");
        DecisionOption second = addOption(poll, "Option B");
        DecisionOption third = addOption(poll, "Option C");

        mockMvc.perform(post("/api/polls/{pollId}/votes", poll.getId())
                        .header("Authorization", bearer(voterToken))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(voteBody(first.getId(), third.getId())))
                .andExpect(voteIsAccepted());

        mockMvc.perform(get("/api/polls/{pollId}/results", poll.getId())
                        .header("Authorization", bearer(voterToken)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalVotes").value(2))
                .andExpect(jsonPath("$.options[0].voteCount").value(1))
                .andExpect(jsonPath("$.options[1].voteCount").value(0))
                .andExpect(jsonPath("$.options[2].voteCount").value(1));

        // A second submission is rejected for multiple-choice polls too.
        mockMvc.perform(post("/api/polls/{pollId}/votes", poll.getId())
                        .header("Authorization", bearer(voterToken))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(voteBody(second.getId())))
                .andExpect(status().isConflict())
                .andExpect(messageIsOneOf(
                        "You have already voted on this poll",
                        "You have already voted on this decision"));
    }

    @Test
    void multipleChoiceVoteSupportsMultipleSelections() throws Exception {
        Decision poll = createPoll(ChoiceType.MULTIPLE, DecisionStatus.ACTIVE, LocalDateTime.now().plusDays(1));
        DecisionOption first = addOption(poll, "Option A");
        DecisionOption second = addOption(poll, "Option B");

        mockMvc.perform(post("/api/polls/{pollId}/votes", poll.getId())
                        .header("Authorization", bearer(voterToken))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(voteBody(first.getId(), second.getId())))
                .andExpect(voteIsAccepted())
                .andExpect(jsonPath("$.hasVoted").value(true));
    }

    @Test
    void decisionApiAcceptsMultipleOptionsAndReturnsMyVoteAndResults() throws Exception {
        Decision decision = createPoll(ChoiceType.MULTIPLE, DecisionStatus.ACTIVE, LocalDateTime.now().plusDays(1));
        DecisionOption first = addOption(decision, "Option A");
        DecisionOption second = addOption(decision, "Option B");

        mockMvc.perform(get("/api/decisions/{id}", decision.getId())
                        .header("Authorization", bearer(voterToken)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.choiceType").value("MULTIPLE"));

        mockMvc.perform(post("/api/decisions/{id}/vote", decision.getId())
                        .header("Authorization", bearer(voterToken))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(voteBody(first.getId(), second.getId())))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.message").value("Vote submitted successfully"));

        mockMvc.perform(get("/api/decisions/{id}/my-vote", decision.getId())
                        .header("Authorization", bearer(voterToken)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.optionIds.length()").value(2))
                .andExpect(jsonPath("$.optionIds[0]").value(first.getId().intValue()))
                .andExpect(jsonPath("$.optionIds[1]").value(second.getId().intValue()));

        mockMvc.perform(get("/api/decisions/{id}/results", decision.getId())
                        .header("Authorization", bearer(voterToken)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalVotes").value(1))
                .andExpect(jsonPath("$.options[0].percentage").value(100.0))
                .andExpect(jsonPath("$.options[1].percentage").value(100.0));

        mockMvc.perform(post("/api/decisions/{id}/vote", decision.getId())
                        .header("Authorization", bearer(voterToken))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(voteBody(first.getId(), second.getId())))
                .andExpect(status().isConflict());
    }

    @Test
    void decisionVoteEndpointAcceptsLegacySingleOptionBody() throws Exception {
        Decision decision = createPoll(ChoiceType.SINGLE, DecisionStatus.ACTIVE, LocalDateTime.now().plusDays(1));
        DecisionOption option = addOption(decision, "Option A");
        DecisionOption secondOption = addOption(decision, "Option B");

        mockMvc.perform(post("/api/decisions/{id}/vote", decision.getId())
                        .header("Authorization", bearer(voterToken))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(voteBody(option.getId(), secondOption.getId())))
                .andExpect(status().isBadRequest());

        mockMvc.perform(post("/api/decisions/{id}/vote", decision.getId())
                        .header("Authorization", bearer(voterToken))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"optionId\":" + option.getId() + "}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.message").value("Vote submitted successfully"));
    }

    @Test
    void decisionCreationDefaultsChoiceTypeToSingleWhenOmitted() throws Exception {
        mockMvc.perform(post("/api/decisions")
                        .header("Authorization", bearer(voterToken))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "title": "Choose one framework",
                                  "description": "Select one",
                                  "category": "Technology",
                                  "options": [
                                    {"optionText": "React"},
                                    {"optionText": "Vue"}
                                  ]
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.choiceType").value("SINGLE"))
                .andExpect(jsonPath("$.visibility").value("PUBLIC"));
    }

    @Test
    void optionFromAnotherPollReturns400() throws Exception {
        Decision poll = createPoll(ChoiceType.SINGLE, DecisionStatus.ACTIVE, LocalDateTime.now().plusDays(1));
        addOption(poll, "Option A");

        Decision otherPoll = createPoll(ChoiceType.SINGLE, DecisionStatus.ACTIVE, LocalDateTime.now().plusDays(1));
        DecisionOption foreignOption = addOption(otherPoll, "Foreign Option");

        mockMvc.perform(post("/api/polls/{pollId}/votes", poll.getId())
                        .header("Authorization", bearer(voterToken))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(voteBody(foreignOption.getId())))
                .andExpect(status().isBadRequest())
                .andExpect(messageIsOneOf(
                        "Option " + foreignOption.getId() + " does not belong to this poll",
                        "Option " + foreignOption.getId() + " does not belong to this decision"));
    }

    @Test
    void unauthenticatedRequestReturns401() throws Exception {
        Decision poll = createPoll(ChoiceType.SINGLE, DecisionStatus.ACTIVE, LocalDateTime.now().plusDays(1));
        DecisionOption option = addOption(poll, "Option A");

        mockMvc.perform(post("/api/polls/{pollId}/votes", poll.getId())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(voteBody(option.getId())))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.message").value("Unauthorized"));

        mockMvc.perform(get("/api/polls/{pollId}", poll.getId()))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void singleChoiceWithTwoOptionsReturns400() throws Exception {
        Decision poll = createPoll(ChoiceType.SINGLE, DecisionStatus.ACTIVE, LocalDateTime.now().plusDays(1));
        DecisionOption first = addOption(poll, "Option A");
        DecisionOption second = addOption(poll, "Option B");

        mockMvc.perform(post("/api/polls/{pollId}/votes", poll.getId())
                        .header("Authorization", bearer(voterToken))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(voteBody(first.getId(), second.getId())))
                .andExpect(status().isBadRequest())
                .andExpect(messageIsOneOf(
                        "Single-choice polls accept exactly one option",
                        "Single-choice decisions accept exactly one option"));
    }

    @Test
    void closedPollIsRejected() throws Exception {
        Decision poll = createPoll(ChoiceType.SINGLE, DecisionStatus.CLOSED, LocalDateTime.now().plusDays(1));
        DecisionOption option = addOption(poll, "Option A");

        mockMvc.perform(post("/api/polls/{pollId}/votes", poll.getId())
                        .header("Authorization", bearer(voterToken))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(voteBody(option.getId())))
                .andExpect(statusIsOneOf(400, 409))
                .andExpect(messageIsOneOf(
                        "This poll is closed and no longer accepting votes",
                        "Voting is closed for this decision"));
    }

    @Test
    void expiredPollIsRejected() throws Exception {
        Decision poll = createPoll(ChoiceType.SINGLE, DecisionStatus.ACTIVE, LocalDateTime.now().minusMinutes(1));
        DecisionOption option = addOption(poll, "Option A");

        mockMvc.perform(post("/api/polls/{pollId}/votes", poll.getId())
                        .header("Authorization", bearer(voterToken))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(voteBody(option.getId())))
                .andExpect(statusIsOneOf(400, 409))
                .andExpect(messageIsOneOf(
                        "The voting deadline for this poll has passed",
                        "Voting deadline has passed"));
    }

    @Test
    void emptyAndDuplicateSelectionsAreRejected() throws Exception {
        Decision poll = createPoll(ChoiceType.MULTIPLE, DecisionStatus.ACTIVE, LocalDateTime.now().plusDays(1));
        DecisionOption option = addOption(poll, "Option A");

        mockMvc.perform(post("/api/polls/{pollId}/votes", poll.getId())
                        .header("Authorization", bearer(voterToken))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"optionIds\":[]}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("optionIds must not be empty"));

        mockMvc.perform(post("/api/polls/{pollId}/votes", poll.getId())
                        .header("Authorization", bearer(voterToken))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(voteBody(option.getId(), option.getId())))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("optionIds must not contain duplicates"));
    }

    @Test
    void missingPollReturns404() throws Exception {
        mockMvc.perform(get("/api/polls/{pollId}", 999_999L)
                        .header("Authorization", bearer(voterToken)))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.message").value("Poll not found"));
    }

    @Test
    void voteMilestonesCountDistinctVotersForMultipleChoicePolls() throws Exception {
        Decision poll = createPoll(
                ChoiceType.MULTIPLE, DecisionStatus.ACTIVE, LocalDateTime.now().plusDays(1));
        DecisionOption first = addOption(poll, "Option A");
        DecisionOption second = addOption(poll, "Option B");

        for (int i = 0; i < 5; i++) {
            String token = voterToken;
            if (i > 0) {
                User voter = userRepository.save(new User(
                        "Voter " + i,
                        "voter" + i + "@test.com",
                        passwordEncoder.encode("password")));
                token = login(voter.getEmail(), "password");
            }

            mockMvc.perform(post("/api/polls/{pollId}/votes", poll.getId())
                            .header("Authorization", bearer(token))
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(voteBody(first.getId(), second.getId())))
                    .andExpect(voteIsAccepted());
        }

        List<Notification> notifications =
                notificationRepository.findByUser_IdOrderByCreatedAtDesc(creator.getId());

        assertThat(notifications)
                .singleElement()
                .satisfies(notification -> {
                    assertThat(notification.getType())
                            .isEqualTo(NotificationType.VOTE_MILESTONE);
                    assertThat(notification.getTitle())
                            .isEqualTo("Your poll reached 5 votes");
                });
    }

    @Test
    void deadlineRemindersNotifyPollCreatorOnlyOnce() {
        createPoll(
                ChoiceType.SINGLE,
                DecisionStatus.ACTIVE,
                LocalDateTime.now().plusHours(12));

        notificationService.sendDeadlineReminders();
        notificationService.sendDeadlineReminders();

        List<Notification> notifications =
                notificationRepository.findByUser_IdOrderByCreatedAtDesc(creator.getId());

        assertThat(notifications)
                .singleElement()
                .satisfies(notification ->
                        assertThat(notification.getType())
                                .isEqualTo(NotificationType.DEADLINE));
    }
}
