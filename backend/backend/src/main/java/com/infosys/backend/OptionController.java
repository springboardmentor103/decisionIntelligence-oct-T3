package com.infosys.backend;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/options")
@CrossOrigin(origins = {
    "http://localhost:5173",
    "http://localhost:5174",
    "http://localhost:5175"
})
public class OptionController {

    @Autowired
    private OptionRepository optionRepository;

    @Autowired
    private DecisionRepository decisionRepository;

    // 1. Create an option for a decision
    @PostMapping
    public ResponseEntity<?> createOption(@RequestBody OptionRequest request) {

        if (request.getOptionText() == null ||
                request.getOptionText().isBlank()) {
            return ResponseEntity.badRequest()
                    .body("Option text is required");
        }

        if (request.getDecisionId() == null) {
            return ResponseEntity.badRequest()
                    .body("Decision ID is required");
        }

        Decision decision = decisionRepository
                .findById(request.getDecisionId())
                .orElse(null);

        if (decision == null) {
            return ResponseEntity.badRequest()
                    .body("Decision not found");
        }

        Option option = new Option();
        option.setOptionText(request.getOptionText());
        option.setDecision(decision);
        option.setVoteCount(0);

        Option savedOption = optionRepository.save(option);

        return ResponseEntity.ok(savedOption);
    }

    // 2. Get all options for a decision
    @GetMapping("/decision/{decisionId}")
    public ResponseEntity<List<Option>> getOptionsByDecision(
            @PathVariable Long decisionId) {

        List<Option> options =
                optionRepository.findByDecisionId(decisionId);

        return ResponseEntity.ok(options);
    }

    // 3. Delete an option
    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteOption(@PathVariable Long id) {

        if (!optionRepository.existsById(id)) {
            return ResponseEntity.notFound().build();
        }

        optionRepository.deleteById(id);

        return ResponseEntity.ok("Option deleted successfully");
    }
}