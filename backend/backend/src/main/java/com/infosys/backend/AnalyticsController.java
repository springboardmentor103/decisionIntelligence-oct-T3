package com.infosys.backend;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/analytics")
public class AnalyticsController {

    private final AnalyticsService analyticsService;

    public AnalyticsController(AnalyticsService analyticsService) {
        this.analyticsService = analyticsService;
    }

    /**
     * Platform-wide aggregated analytics summary.
     */
    @GetMapping("/overview")
    public ResponseEntity<AnalyticsOverviewDTO> getOverview() {
        AnalyticsOverviewDTO overview = analyticsService.getPlatformOverview();
        return ResponseEntity.ok(overview);
    }

    /**
     * Decision-specific drill-down analytics.
     */
    @GetMapping("/decisions/{id}")
    public ResponseEntity<DecisionAnalyticsDTO> getDecisionAnalytics(@PathVariable Long id) {
        DecisionAnalyticsDTO analytics = analyticsService.getDecisionAnalytics(id);
        return ResponseEntity.ok(analytics);
    }
}
