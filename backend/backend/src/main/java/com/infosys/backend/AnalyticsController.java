package com.infosys.backend;

import java.nio.charset.StandardCharsets;

import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/analytics")
public class AnalyticsController {

    private final AnalyticsService analyticsService;

    public AnalyticsController(AnalyticsService analyticsService) {
        this.analyticsService = analyticsService;
    }

    /**
     * Platform-wide aggregated analytics summary with optional filters.
     */
    @GetMapping("/overview")
    public ResponseEntity<AnalyticsOverviewDTO> getOverview(
            @RequestParam(required = false, defaultValue = "7d") String range,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) String status,
            @RequestParam(required = false, defaultValue = "votes") String sort) {
        AnalyticsOverviewDTO overview = analyticsService.getPlatformOverview(range, category, status, sort);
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

    /**
     * Downloadable CSV report for platform-wide analytics (supports active filters).
     */
    @GetMapping(value = "/export/csv", produces = "text/csv;charset=UTF-8")
    public ResponseEntity<byte[]> exportOverviewCsv(
            @RequestParam(required = false, defaultValue = "7d") String range,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) String status,
            @RequestParam(required = false, defaultValue = "votes") String sort) {
        String csv = analyticsService.exportPlatformOverviewCsv(range, category, status, sort);
        return buildCsvDownloadResponse(csv, "decisionhub-analytics-report.csv");
    }

    /**
     * Downloadable CSV report for a single decision's analytics breakdown.
     */
    @GetMapping(value = "/decisions/{id}/export/csv", produces = "text/csv;charset=UTF-8")
    public ResponseEntity<byte[]> exportDecisionCsv(@PathVariable Long id) {
        String csv = analyticsService.exportDecisionAnalyticsCsv(id);
        return buildCsvDownloadResponse(csv, "decision-" + id + "-analytics-report.csv");
    }

    private ResponseEntity<byte[]> buildCsvDownloadResponse(String csvContent, String filename) {
        byte[] bytes = csvContent.getBytes(StandardCharsets.UTF_8);
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(new MediaType("text", "csv", StandardCharsets.UTF_8));
        headers.setContentDisposition(ContentDisposition.attachment().filename(filename).build());
        return ResponseEntity.ok()
                .headers(headers)
                .body(bytes);
    }
}
