package com.infosys.backend;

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

import java.time.LocalDateTime;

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
}
