package com.infosys.backend;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.GrantedAuthority;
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
    @Transactional(readOnly = true)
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

        User creator = userRepository.findByEmail(authenticatedUser.getUsername())
                .orElse(null);

        if (creator == null) {
            return ResponseEntity.status(401).body("Authenticated user was not found");
        }

        // Develop's category auto-creation keeps name-based poll creation working
        // while still honouring an explicit categoryId when supplied.
        Category category = null;
        if (request.getCategoryId() != null) {
            category = categoryRepository.findById(request.getCategoryId()).orElse(null);
        } else if (request.getCategory() != null && !request.getCategory().isBlank()) {
            String categoryName = request.getCategory().trim();
            category = categoryRepository.findByNameIgnoreCase(categoryName)
                    .orElseGet(() -> categoryRepository.save(new Category(categoryName)));
        }

        if (category == null) {
            return ResponseEntity.badRequest().body("A valid category is required");
        }

        Community community = null;

        if (request.getCommunityId() != null) {
            community = communityRepository.findById(request.getCommunityId())
                    .orElse(null);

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

        String choiceType = request.getChoiceType();

        if (choiceType == null || choiceType.isBlank()) {
            choiceType = ChoiceType.SINGLE.name();
        }

        try {
            decision.setChoiceType(
                    ChoiceType.valueOf(choiceType.trim().toUpperCase(Locale.ROOT)));
        } catch (IllegalArgumentException exception) {
            return ResponseEntity.badRequest()
                    .body("Choice type must be SINGLE or MULTIPLE");
        }

        if (request.getVisibility() != null) {
            String visibility = request.getVisibility()
                    .trim().toUpperCase(Locale.ROOT);

            if (!visibility.equals("PUBLIC") && !visibility.equals("PRIVATE")) {
                return ResponseEntity.badRequest()
                        .body("Visibility must be PUBLIC or PRIVATE");
            }

            decision.setVisibility(visibility);
        }

        decision.setDeadline(request.getDeadline());

        Decision savedDecision = decisionRepository.save(decision);

        List<DecisionOption> options = new ArrayList<>();

        for (OptionRequest optionRequest : request.getOptions()) {
            options.add(new DecisionOption(
                    savedDecision,
                    optionRequest.getOptionText().trim()));
        }

        List<DecisionOption> savedOptions = optionRepository.saveAll(options);

        return ResponseEntity.ok(DecisionResponse.from(savedDecision, savedOptions));
    }

    @GetMapping("/{id}")
    @Transactional(readOnly = true)
    public ResponseEntity<DecisionResponse> getDecision(@PathVariable Long id) {
        return decisionRepository.findById(id)
                .map(decision -> ResponseEntity.ok(DecisionResponse.from(
                        decision,
                        optionRepository.findByDecisionIdOrderByIdAsc(decision.getId()))))
                .orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/user/{userId}")
    @Transactional(readOnly = true)
    public ResponseEntity<List<DecisionResponse>> getUserDecisions(
            @PathVariable Long userId) {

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
            @RequestBody DecisionRequest request,
            @AuthenticationPrincipal UserDetails authenticatedUser) {

        if (authenticatedUser == null) {
            return ResponseEntity.status(401)
                    .body(Map.of("message", "Authentication is required"));
        }

        Decision decision = decisionRepository.findById(id).orElse(null);

        if (decision == null) {
            return ResponseEntity.notFound().build();
        }

        Long currentUserId = authenticatedUser instanceof UserPrincipal principal
                ? principal.getId()
                : null;

        boolean admin = authenticatedUser.getAuthorities().stream()
                .map(GrantedAuthority::getAuthority)
                .anyMatch("ROLE_ADMIN"::equals);

        boolean creator = currentUserId != null
                && decision.getCreator() != null
                && Objects.equals(decision.getCreator().getId(), currentUserId);

        // Editing follows the same policy as deletion: the creator or an
        // administrator. Moderators do not automatically gain edit rights.
        if (!creator && !admin) {
            return ResponseEntity.status(403).body(Map.of(
                    "message",
                    "Only the poll creator or an administrator can update this poll"));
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
            String visibility = request.getVisibility()
                    .trim().toUpperCase(Locale.ROOT);

            if (!visibility.equals("PUBLIC") && !visibility.equals("PRIVATE")) {
                return ResponseEntity.badRequest()
                        .body("Visibility must be PUBLIC or PRIVATE");
            }

            decision.setVisibility(visibility);
        }

        if (request.getDeadline() != null) {
            decision.setDeadline(request.getDeadline());
        }

        if (request.getChoiceType() != null
                && !request.getChoiceType().isBlank()) {

            String choiceTypeUpper =
                    request.getChoiceType().trim().toUpperCase(Locale.ROOT);

            if (!"SINGLE".equals(choiceTypeUpper)
                    && !"MULTIPLE".equals(choiceTypeUpper)) {
                return ResponseEntity.badRequest()
                        .body("Choice type must be SINGLE or MULTIPLE");
            }

            decision.setChoiceType(ChoiceType.valueOf(choiceTypeUpper));
        }

        if (request.getStatus() != null && !request.getStatus().isBlank()) {
            String status = request.getStatus().trim().toUpperCase(Locale.ROOT);
            if (!status.equals("ACTIVE") && !status.equals("CLOSED")) {
                return ResponseEntity.badRequest()
                        .body("Status must be ACTIVE or CLOSED");
            }
            decision.setStatus(DecisionStatus.valueOf(status));
        }

        Decision updatedDecision = decisionRepository.save(decision);

        return ResponseEntity.ok(DecisionResponse.from(
                updatedDecision,
                optionRepository.findByDecisionIdOrderByIdAsc(updatedDecision.getId())));
    }

    @DeleteMapping("/{id}")
    @Transactional
    public ResponseEntity<?> deleteDecision(
            @PathVariable Long id,
            @AuthenticationPrincipal UserDetails authenticatedUser) {

        if (authenticatedUser == null) {
            return ResponseEntity.status(401)
                    .body(Map.of("message", "Authentication is required"));
        }

        Decision decision = decisionRepository.findById(id).orElse(null);

        if (decision == null) {
            return ResponseEntity.notFound().build();
        }

        Long currentUserId = authenticatedUser instanceof UserPrincipal principal
                ? principal.getId()
                : null;

        boolean admin = authenticatedUser.getAuthorities().stream()
                .map(GrantedAuthority::getAuthority)
                .anyMatch("ROLE_ADMIN"::equals);

        boolean creator = currentUserId != null
                && decision.getCreator() != null
                && Objects.equals(decision.getCreator().getId(), currentUserId);

        if (!creator && !admin) {
            return ResponseEntity.status(403).body(Map.of(
                    "message",
                    "Only the poll creator or an administrator can delete this poll"));
        }

        // Soft delete: votes, options, comments and reports stay intact.
        decision.setDeleted(true);
        decisionRepository.save(decision);

        return ResponseEntity.ok(Map.of("message", "Poll deleted successfully"));
    }
}
