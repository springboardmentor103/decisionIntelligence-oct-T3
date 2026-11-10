package com.infosys.backend;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api")
@CrossOrigin(origins = {
        "http://localhost:5173",
        "http://localhost:5174",
        "http://localhost:5175"
})
public class CommunityController {

    private final CommunityService communityService;

    public CommunityController(CommunityService communityService) {
        this.communityService = communityService;
    }

    // GET /api/categories
    // GET /api/communities/categories
    @GetMapping({
            "/categories",
            "/communities/categories"
    })
    public ResponseEntity<List<String>> getCategories() {
        return ResponseEntity.ok(communityService.getCategories());
    }

    // GET /api/communities
    // GET /api/communities?category=Technology&search=developer
    @GetMapping("/communities")
    public ResponseEntity<List<CommunityDTO>> getCommunities(
            @RequestParam(required = false) String category,
            @RequestParam(required = false) String search) {

        return ResponseEntity.ok(
                communityService.getCommunities(category, search)
        );
    }

    // GET /api/communities/{id}
    @GetMapping("/communities/{id}")
    public ResponseEntity<CommunityDTO> getCommunityById(
            @PathVariable Long id) {

        return ResponseEntity.ok(
                communityService.getCommunityById(id)
        );
    }

    // GET /api/communities/{id}/decisions
    @GetMapping("/communities/{id}/decisions")
    public ResponseEntity<List<DecisionDTO>> getCommunityDecisions(@PathVariable Long id) {
        return ResponseEntity.ok(communityService.getDecisionsForCommunity(id));
    }

    // GET /api/decisions/public
    @GetMapping("/decisions/public")
    public ResponseEntity<List<DecisionDTO>> getPublicDecisions(
            @RequestParam(required = false) String category,
            @RequestParam(required = false) String search) {
        return ResponseEntity.ok(communityService.getPublicDecisions(category, search));
    }
}
