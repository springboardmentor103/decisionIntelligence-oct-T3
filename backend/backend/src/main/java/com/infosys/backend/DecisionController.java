
package com.infosys.backend;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/decisions")
@CrossOrigin(origins = {
    "http://localhost:5173",
    "http://localhost:5174",
    "http://localhost:5175"
})
public class DecisionController {

    @Autowired
    private DecisionRepository decisionRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private CategoryRepository categoryRepository;

    @Autowired
    private CommunityRepository communityRepository;

    @Autowired
    private DecisionOptionRepository optionRepository;

    @GetMapping
    public ResponseEntity<List<DecisionResponse>> getDecisions() {
        List<DecisionResponse> decisions = decisionRepository.findAll().stream()
                .map(decision -> DecisionResponse.from(
                        decision,
                        optionRepository.findByDecisionIdOrderByIdAsc(decision.getId())))
                .toList();
        return ResponseEntity.ok(decisions);
    }

    @PostMapping
    @Transactional
    public ResponseEntity<?> createDecision(
            @RequestBody DecisionRequest request,
            @AuthenticationPrincipal UserDetails authenticatedUser) {

        if (request.getTitle() == null || request.getTitle().isBlank()) {
            return ResponseEntity.badRequest().body("Decision title is required");
        }

        if (request.getOptions() == null || request.getOptions().size() < 2
                || request.getOptions().stream().anyMatch(option ->
                        option == null || option.getOptionText() == null
                                || option.getOptionText().isBlank())) {
            return ResponseEntity.badRequest()
                    .body("At least two non-empty options are required");
        }

        if (authenticatedUser == null) {
            return ResponseEntity.status(401).body("Authentication is required");
        }

        User creator = userRepository.findByEmail(authenticatedUser.getUsername()).orElse(null);
        if (creator == null) {
            return ResponseEntity.status(401).body("Authenticated user was not found");
        }

        Category category = request.getCategoryId() != null
                ? categoryRepository.findById(request.getCategoryId()).orElse(null)
                : request.getCategory() == null
                        ? null
                        : categoryRepository.findByNameIgnoreCase(request.getCategory()).orElse(null);

        if (category == null) {
            return ResponseEntity.badRequest().body("A valid category is required");
        }

        Community community = null;

        if (request.getCommunityId() != null) {
            community = communityRepository.findById(request.getCommunityId()).orElse(null);

            if (community == null) {
                return ResponseEntity.badRequest().body("Community not found");
            }
        }

        Decision decision = new Decision();

        decision.setTitle(request.getTitle());
        decision.setDescription(request.getDescription());
        decision.setCreator(creator);
        decision.setCommunity(community);
        decision.setCategory(category);

        if (request.getChoiceType() != null) {
            try {
                decision.setChoiceType(ChoiceType.valueOf(
                        request.getChoiceType().trim().toUpperCase(Locale.ROOT)));
            } catch (IllegalArgumentException exception) {
                return ResponseEntity.badRequest().body("Choice type must be SINGLE or MULTIPLE");
            }
        }

        if (request.getVisibility() != null) {
            String visibility = request.getVisibility().toUpperCase();

            if (!visibility.equals("PUBLIC") && !visibility.equals("PRIVATE")) {
                return ResponseEntity.badRequest()
                        .body("Visibility must be PUBLIC or PRIVATE");
            }

            decision.setVisibility(visibility);
        }

        String choiceType = request.getChoiceType();
        if (choiceType == null || choiceType.isBlank()) {
            choiceType = "SINGLE";
        }
        String choiceTypeUpper = choiceType.toUpperCase();
        if (!"SINGLE".equals(choiceTypeUpper) && !"MULTIPLE".equals(choiceTypeUpper)) {
            return ResponseEntity.badRequest().body("Choice type must be SINGLE or MULTIPLE");
        }
        decision.setChoiceType(choiceTypeUpper);

        decision.setDeadline(request.getDeadline());

        Decision savedDecision = decisionRepository.save(decision);
        List<DecisionOption> options = new ArrayList<>();
        for (OptionRequest optionRequest : request.getOptions()) {
            options.add(new DecisionOption(savedDecision, optionRequest.getOptionText().trim()));
        }
        List<DecisionOption> savedOptions = optionRepository.saveAll(options);

        return ResponseEntity.ok(DecisionResponse.from(savedDecision, savedOptions));
    }

    @GetMapping("/{id}")
    public ResponseEntity<DecisionResponse> getDecision(@PathVariable Long id) {
        return decisionRepository.findById(id)
                .map(decision -> ResponseEntity.ok(DecisionResponse.from(
                        decision,
                        optionRepository.findByDecisionIdOrderByIdAsc(decision.getId()))))
                .orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/user/{userId}")
    public ResponseEntity<List<DecisionResponse>> getUserDecisions(@PathVariable Long userId) {
        List<DecisionResponse> decisions = decisionRepository.findByCreatorId(userId).stream()
                .map(decision -> DecisionResponse.from(
                        decision,
                        optionRepository.findByDecisionIdOrderByIdAsc(decision.getId())))
                .toList();
        return ResponseEntity.ok(decisions);
    }

    @PutMapping("/{id}")
    @Transactional
    public ResponseEntity<?> updateDecision(
            @PathVariable Long id,
            @RequestBody DecisionRequest request) {

        Decision decision = decisionRepository.findById(id).orElse(null);

        if (decision == null) {
            return ResponseEntity.notFound().build();
        }

        if (request.getTitle() != null) {
            if (request.getTitle().isBlank()) {
                return ResponseEntity.badRequest()
                        .body("Decision title cannot be empty");
            }

            decision.setTitle(request.getTitle());
        }

        if (request.getDescription() != null) {
            decision.setDescription(request.getDescription());
        }

        if (request.getCommunityId() != null) {

            Community community = communityRepository
                    .findById(request.getCommunityId())
                    .orElse(null);

            if (community == null) {
                return ResponseEntity.badRequest().body("Community not found");
            }

            decision.setCommunity(community);
        }

        if (request.getCategoryId() != null) {

            Category category = categoryRepository
                    .findById(request.getCategoryId())
                    .orElse(null);

            if (category == null) {
                return ResponseEntity.badRequest().body("Category not found");
            }

            decision.setCategory(category);
        }

        if (request.getVisibility() != null) {
            String visibility = request.getVisibility().toUpperCase();

            if (!visibility.equals("PUBLIC") && !visibility.equals("PRIVATE")) {
                return ResponseEntity.badRequest()
                        .body("Visibility must be PUBLIC or PRIVATE");
            }

            decision.setVisibility(visibility);
        }

        if (request.getDeadline() != null) {
            decision.setDeadline(request.getDeadline());
        }

<<<<<<< HEAD
        if (request.getStatus() != null) {
            String status = request.getStatus().toUpperCase();
            if (!status.equals("ACTIVE") && !status.equals("CLOSED")) {
                return ResponseEntity.badRequest()
                        .body("Status must be ACTIVE or CLOSED");
            }
            decision.setStatus(DecisionStatus.valueOf(status));
        }
=======
        if (request.getChoiceType() != null && !request.getChoiceType().isBlank()) {
            String choiceTypeUpper = request.getChoiceType().toUpperCase();
            if (!"SINGLE".equals(choiceTypeUpper) && !"MULTIPLE".equals(choiceTypeUpper)) {
                return ResponseEntity.badRequest().body("Choice type must be SINGLE or MULTIPLE");
            }
            decision.setChoiceType(choiceTypeUpper);
        }

        Decision updatedDecision = decisionRepository.save(decision);
>>>>>>> origin/develop

        Decision updatedDecision = decisionRepository.save(decision);
        return ResponseEntity.ok(DecisionResponse.from(
                updatedDecision,
                optionRepository.findByDecisionIdOrderByIdAsc(updatedDecision.getId())));
    }

    @DeleteMapping("/{id}")
    @Transactional
    public ResponseEntity<?> deleteDecision(@PathVariable Long id) {

        if (!decisionRepository.existsById(id)) {
            return ResponseEntity.notFound().build();
        }

        optionRepository.deleteAll(optionRepository.findByDecisionIdOrderByIdAsc(id));
        decisionRepository.deleteById(id);

        return ResponseEntity.ok("Decision deleted successfully");
    }
}
