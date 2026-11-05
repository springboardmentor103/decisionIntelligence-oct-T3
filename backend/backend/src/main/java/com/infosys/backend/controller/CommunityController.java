package com.infosys.backend.controller;

import com.infosys.backend.dto.CommunityDTO;
import com.infosys.backend.dto.DecisionDTO;
import com.infosys.backend.service.CommunityService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api")
@CrossOrigin(origins = {"http://localhost:5173", "http://localhost:5174", "http://localhost:5175"})
public class CommunityController {

    private final CommunityService communityService;

    public CommunityController(CommunityService communityService) {
        this.communityService = communityService;
    }

    /**
     * Category list endpoint:
     * Supports both /api/categories and /api/communities/categories
     */
    @GetMapping({"/communities/categories", "/categories"})
    public ResponseEntity<List<String>> getCategories() {
        return ResponseEntity.ok(communityService.getCategories());
    }

    /**
     * Community list with category filtering and keyword search:
     * GET /api/communities?category=Technology&search=developer
     */
    @GetMapping("/communities")
    public ResponseEntity<List<CommunityDTO>> getCommunities(
            @RequestParam(name = "category", required = false) String category,
            @RequestParam(name = "search", required = false) String search) {
        return ResponseEntity.ok(communityService.getCommunities(category, search));
    }

    /**
     * Single community detail:
     * GET /api/communities/{id}
     */
    @GetMapping("/communities/{id}")
    public ResponseEntity<CommunityDTO> getCommunityById(@PathVariable("id") Long id) {
        return ResponseEntity.ok(communityService.getCommunityById(id));
    }

    /**
     * Public decisions within a community:
     * GET /api/communities/{id}/decisions
     */
    @GetMapping("/communities/{id}/decisions")
    public ResponseEntity<List<DecisionDTO>> getCommunityDecisions(@PathVariable("id") Long id) {
        return ResponseEntity.ok(communityService.getDecisionsForCommunity(id));
    }

    /**
     * Public decisions browsing across all communities:
     * GET /api/decisions/public?category=Technology&search=stack
     */
    @GetMapping("/decisions/public")
    public ResponseEntity<List<DecisionDTO>> getPublicDecisions(
            @RequestParam(name = "category", required = false) String category,
            @RequestParam(name = "search", required = false) String search) {
        return ResponseEntity.ok(communityService.getPublicDecisions(category, search));
    }
}
