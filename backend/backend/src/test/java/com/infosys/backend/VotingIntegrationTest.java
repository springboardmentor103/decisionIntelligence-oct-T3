package com.infosys.backend;

import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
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
                .andExpect(status().isOk())
                .andReturn();
        return JsonPath.read(result.getResponse().getContentAsString(), "$.token");
    }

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
    }
}
