package com.infosys.backend;

import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
<<<<<<< HEAD
import org.springframework.security.crypto.password.PasswordEncoder;
=======
>>>>>>> origin/develop
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.transaction.annotation.Transactional;

<<<<<<< HEAD
import java.time.LocalDateTime;

=======
import static org.assertj.core.api.Assertions.assertThat;
>>>>>>> origin/develop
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
<<<<<<< HEAD
    private DecisionRepository decisionRepository;

    @Autowired
    private DecisionOptionRepository optionRepository;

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
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.message").value("Vote submitted successfully"))
                .andExpect(jsonPath("$.hasVoted").value(true));

        mockMvc.perform(post("/api/polls/{pollId}/votes", poll.getId())
                        .header("Authorization", bearer(voterToken))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(voteBody(second.getId())))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message").value("You have already voted on this poll"));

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
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.hasVoted").value(true));

        mockMvc.perform(get("/api/polls/{pollId}/results", poll.getId())
                        .header("Authorization", bearer(voterToken)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalVotes").value(2))
                .andExpect(jsonPath("$.options[0].voteCount").value(1))
                .andExpect(jsonPath("$.options[1].voteCount").value(0))
                .andExpect(jsonPath("$.options[2].voteCount").value(1));

        // A second submission is still rejected for multiple-choice polls.
        mockMvc.perform(post("/api/polls/{pollId}/votes", poll.getId())
                        .header("Authorization", bearer(voterToken))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(voteBody(second.getId())))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message").value("You have already voted on this poll"));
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
                .andExpect(jsonPath("$.totalVotes").value(2))
                .andExpect(jsonPath("$.options[0].percentage").value(50.0))
                .andExpect(jsonPath("$.options[1].percentage").value(50.0));

        mockMvc.perform(post("/api/decisions/{id}/vote", decision.getId())
                        .header("Authorization", bearer(voterToken))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(voteBody(first.getId(), second.getId())))
                .andExpect(status().isConflict());
    }

    @Test
    void decisionVoteEndpointStillAcceptsLegacySingleOptionBody() throws Exception {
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
    void decisionCreationPersistsChoiceTypeInResponse() throws Exception {
        mockMvc.perform(post("/api/decisions")
                        .header("Authorization", bearer(voterToken))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "title": "Choose a framework",
                                  "description": "Select all that apply",
                                  "category": "Technology",
                                  "visibility": "PUBLIC",
                                  "choiceType": "MULTIPLE",
                                  "options": [
                                    {"optionText": "React"},
                                    {"optionText": "Vue"}
                                  ]
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.visibility").value("PUBLIC"))
                .andExpect(jsonPath("$.choiceType").value("MULTIPLE"))
                .andExpect(jsonPath("$.options.length()").value(2));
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
                .andExpect(jsonPath("$.message")
                        .value("Option " + foreignOption.getId() + " does not belong to this poll"));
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
                .andExpect(jsonPath("$.message").value("Single-choice polls accept exactly one option"));
    }

    @Test
    void closedPollIsRejected() throws Exception {
        Decision poll = createPoll(ChoiceType.SINGLE, DecisionStatus.CLOSED, LocalDateTime.now().plusDays(1));
        DecisionOption option = addOption(poll, "Option A");

        mockMvc.perform(post("/api/polls/{pollId}/votes", poll.getId())
                        .header("Authorization", bearer(voterToken))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(voteBody(option.getId())))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message").value("This poll is closed and no longer accepting votes"));
    }

    @Test
    void expiredPollIsRejected() throws Exception {
        Decision poll = createPoll(ChoiceType.SINGLE, DecisionStatus.ACTIVE, LocalDateTime.now().minusMinutes(1));
        DecisionOption option = addOption(poll, "Option A");

        mockMvc.perform(post("/api/polls/{pollId}/votes", poll.getId())
                        .header("Authorization", bearer(voterToken))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(voteBody(option.getId())))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message").value("The voting deadline for this poll has passed"));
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

    private String login(String email, String password) throws Exception {
        MvcResult result = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"" + email + "\",\"password\":\"" + password + "\"}"))
=======
    private CategoryRepository categoryRepository;

    private String bearer;
    private String userEmail;
    private Long categoryId;

    @BeforeEach
    void setUp() throws Exception {
        bearer = bearerToken();
        categoryId = categoryRepository.save(new Category("VT-" + System.nanoTime())).getId();
    }

    // ------------------------------------------------------------------
    // helpers
    // ------------------------------------------------------------------

    private String bearerToken() throws Exception {
        userEmail = "voter-" + System.nanoTime() + "@test.com";
        registerUser(userEmail);
        return "Bearer " + loginToken(userEmail);
    }

    private void registerUser(String email) throws Exception {
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Voter\",\"email\":\"" + email + "\",\"password\":\"password123\"}"))
                .andExpect(status().isOk());
    }

    private String loginToken(String email) throws Exception {
        MvcResult result = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"" + email + "\",\"password\":\"password123\"}"))
>>>>>>> origin/develop
                .andExpect(status().isOk())
                .andReturn();
        return JsonPath.read(result.getResponse().getContentAsString(), "$.token");
    }

<<<<<<< HEAD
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
=======
    private Long createDecision(String title, String choiceType) throws Exception {
        String body;
        if (choiceType == null) {
            body = "{\"title\":\"" + title + "\",\"creatorId\":" + creatorId()
                    + ",\"categoryId\":" + categoryId + "}";
        } else {
            body = "{\"title\":\"" + title + "\",\"creatorId\":" + creatorId()
                    + ",\"categoryId\":" + categoryId + ",\"choiceType\":\"" + choiceType + "\"}";
        }
        MvcResult result = mockMvc.perform(post("/api/decisions")
                        .header("Authorization", bearer)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isOk())
                .andReturn();
        return ((Number) JsonPath.read(result.getResponse().getContentAsString(), "$.id")).longValue();
    }

    private Long creatorId() {
        return userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new IllegalStateException("registered user not found"))
                .getId();
    }

    private Long createOption(Long decisionId, String text) throws Exception {
        MvcResult result = mockMvc.perform(post("/api/options")
                        .header("Authorization", bearer)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"optionText\":\"" + text + "\",\"decisionId\":" + decisionId + "}"))
                .andExpect(status().isOk())
                .andReturn();
        return ((Number) JsonPath.read(result.getResponse().getContentAsString(), "$.id")).longValue();
    }

    private void performVote(Long decisionId, String body, int expectedStatus) throws Exception {
        mockMvc.perform(post("/api/decisions/" + decisionId + "/vote")
                        .header("Authorization", bearer)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().is(expectedStatus));
    }

    // ------------------------------------------------------------------
    // tests
    // ------------------------------------------------------------------

    @Test
    void createDecisionWithoutChoiceTypeDefaultsToSingle() throws Exception {
        Long decisionId = createDecision("No choice type", null);
        mockMvc.perform(get("/api/decisions/" + decisionId)
                        .header("Authorization", bearer))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.choiceType").value("SINGLE"));
    }

    @Test
    void createDecisionWithMultipleChoiceType() throws Exception {
        Long decisionId = createDecision("With choice type", "MULTIPLE");
        mockMvc.perform(get("/api/decisions/" + decisionId)
                        .header("Authorization", bearer))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.choiceType").value("MULTIPLE"));
    }

    @Test
    void singleChoiceFirstVote200ThenDuplicate409() throws Exception {
        Long decisionId = createDecision("Single", "SINGLE");
        Long optionId = createOption(decisionId, "Option A");

        performVote(decisionId, "{\"optionIds\":[" + optionId + "]}", 200);
        performVote(decisionId, "{\"optionIds\":[" + optionId + "]}", 409);
    }

    @Test
    void multipleChoiceTwoOptions200() throws Exception {
        Long decisionId = createDecision("Multiple", "MULTIPLE");
        Long optionA = createOption(decisionId, "Option A");
        Long optionB = createOption(decisionId, "Option B");

        performVote(decisionId, "{\"optionIds\":[" + optionA + "," + optionB + "]}", 200);
    }

    @Test
    void optionFromAnotherDecisionReturns400() throws Exception {
        Long decisionA = createDecision("Decision A", "SINGLE");
        Long optionA = createOption(decisionA, "Option A");
        Long decisionB = createDecision("Decision B", "SINGLE");
        Long optionB = createOption(decisionB, "Option B");

        performVote(decisionA, "{\"optionIds\":[" + optionB + "]}", 400);
    }

    @Test
    void singleChoiceWithTwoOptionsReturns400() throws Exception {
        Long decisionId = createDecision("Single", "SINGLE");
        Long optionA = createOption(decisionId, "Option A");
        Long optionB = createOption(decisionId, "Option B");

        performVote(decisionId, "{\"optionIds\":[" + optionA + "," + optionB + "]}", 400);
    }

    @Test
    void noTokenReturns401() throws Exception {
        Long decisionId = createDecision("No token", "SINGLE");
        Long optionId = createOption(decisionId, "Option A");

        mockMvc.perform(post("/api/decisions/" + decisionId + "/vote")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"optionIds\":[" + optionId + "]}"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void legacyOptionIdBodyWorks() throws Exception {
        Long decisionId = createDecision("Legacy", "SINGLE");
        Long optionId = createOption(decisionId, "Option A");

        performVote(decisionId, "{\"optionId\":" + optionId + "}", 200);
    }

    @Test
    void myVoteReturnsHasVotedTrueAfterVoting() throws Exception {
        Long decisionId = createDecision("My vote", "SINGLE");
        Long optionId = createOption(decisionId, "Option A");

        mockMvc.perform(get("/api/decisions/" + decisionId + "/my-vote")
                        .header("Authorization", bearer))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.hasVoted").value(false));

        performVote(decisionId, "{\"optionIds\":[" + optionId + "]}", 200);

        mockMvc.perform(get("/api/decisions/" + decisionId + "/my-vote")
                        .header("Authorization", bearer))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.hasVoted").value(true))
                .andExpect(jsonPath("$.optionIds").isNotEmpty());
    }

    @Test
    void resultsCountsMatchVotes() throws Exception {
        Long decisionId = createDecision("Results", "MULTIPLE");
        Long optionA = createOption(decisionId, "Option A");
        Long optionB = createOption(decisionId, "Option B");

        performVote(decisionId, "{\"optionIds\":[" + optionA + "," + optionB + "]}", 200);

        MvcResult result = mockMvc.perform(get("/api/decisions/" + decisionId + "/results")
                        .header("Authorization", bearer))
                .andExpect(status().isOk())
                .andReturn();

        String content = result.getResponse().getContentAsString();
        assertThat((Number) JsonPath.read(content, "$.totalVotes")).isEqualTo(1);
        assertThat((Number) JsonPath.read(content, "$.options[0].voteCount")).isEqualTo(1);
        assertThat((Number) JsonPath.read(content, "$.options[1].voteCount")).isEqualTo(1);
        assertThat((Number) JsonPath.read(content, "$.options[0].percentage")).isEqualTo(100.0);
        assertThat((Number) JsonPath.read(content, "$.options[1].percentage")).isEqualTo(100.0);
>>>>>>> origin/develop
    }
}
