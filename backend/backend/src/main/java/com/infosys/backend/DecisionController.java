
package com.infosys.backend;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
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

    // Create a new decision
    @PostMapping
    public ResponseEntity<?> createDecision(@RequestBody DecisionRequest request) {

        if (request.getTitle() == null || request.getTitle().isBlank()) {
            return ResponseEntity.badRequest().body("Decision title is required");
        }

        if (request.getCreatorId() == null) {
            return ResponseEntity.badRequest().body("Creator ID is required");
        }

        if (request.getCategoryId() == null) {
            return ResponseEntity.badRequest().body("Category ID is required");
        }

        User creator = userRepository.findById(request.getCreatorId()).orElse(null);

        if (creator == null) {
            return ResponseEntity.badRequest().body("User not found");
        }

        Category category = categoryRepository.findById(request.getCategoryId()).orElse(null);

        if (category == null) {
            return ResponseEntity.badRequest().body("Category not found");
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

        return ResponseEntity.ok(savedDecision);
    }

    // Get decision by ID
    @GetMapping("/{id}")
    public ResponseEntity<?> getDecision(@PathVariable Long id) {

        return decisionRepository.findById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    // Get all decisions created by a user
    @GetMapping("/user/{userId}")
    public ResponseEntity<List<Decision>> getUserDecisions(@PathVariable Long userId) {

        List<Decision> decisions = decisionRepository.findByCreatorId(userId);

        return ResponseEntity.ok(decisions);
    }

    // Update an existing decision
    @PutMapping("/{id}")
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

        if (request.getChoiceType() != null && !request.getChoiceType().isBlank()) {
            String choiceTypeUpper = request.getChoiceType().toUpperCase();
            if (!"SINGLE".equals(choiceTypeUpper) && !"MULTIPLE".equals(choiceTypeUpper)) {
                return ResponseEntity.badRequest().body("Choice type must be SINGLE or MULTIPLE");
            }
            decision.setChoiceType(choiceTypeUpper);
        }

        Decision updatedDecision = decisionRepository.save(decision);

        return ResponseEntity.ok(updatedDecision);
    }

    // Delete a decision
    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteDecision(@PathVariable Long id) {

        if (!decisionRepository.existsById(id)) {
            return ResponseEntity.notFound().build();
        }

        decisionRepository.deleteById(id);

        return ResponseEntity.ok("Decision deleted successfully");
    }
}
