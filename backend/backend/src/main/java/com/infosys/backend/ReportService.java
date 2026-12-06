package com.infosys.backend;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ReportService {

    private final ReportRepository reportRepository;
    private final UserRepository userRepository;
    private final DecisionRepository decisionRepository;
    private final CommentRepository commentRepository;
    private final ModerationAuthorization moderationAuthorization;

    public ReportService(
            ReportRepository reportRepository,
            UserRepository userRepository,
            DecisionRepository decisionRepository,
            CommentRepository commentRepository,
            ModerationAuthorization moderationAuthorization) {

        this.reportRepository = reportRepository;
        this.userRepository = userRepository;
        this.decisionRepository = decisionRepository;
        this.commentRepository = commentRepository;
        this.moderationAuthorization = moderationAuthorization;
    }

    @Transactional
    public ReportResponse createReport(
            ReportRequest request,
            UserPrincipal principal) {

        Long reporterId = moderationAuthorization.requireUserId(principal);

        if (request == null) {
            throw ApiException.badRequest("Report request is required");
        }

        if (request.getTargetType() == null) {
            throw ApiException.badRequest("Target type is required");
        }

        if (request.getTargetId() == null) {
            throw ApiException.badRequest("Target ID is required");
        }

        if (request.getReason() == null || request.getReason().isBlank()) {
            throw ApiException.badRequest("Report reason is required");
        }

        String reason = request.getReason().trim();
        if (reason.length() > 255) {
            throw ApiException.badRequest(
                    "Report reason must be at most 255 characters");
        }

        validateTarget(request.getTargetType(), request.getTargetId());

        if (reportRepository.existsByReporter_IdAndTargetTypeAndTargetId(
                reporterId, request.getTargetType(), request.getTargetId())) {
            throw ApiException.conflict("You have already reported this content");
        }

        User reporter = userRepository.findById(reporterId)
                .orElseThrow(() -> ApiException.unauthorized("Unauthorized"));

        Report report = reportRepository.save(new Report(
                reporter,
                request.getTargetType(),
                request.getTargetId(),
                reason));

        return toResponse(report);
    }

    private void validateTarget(ReportTargetType targetType, Long targetId) {
        boolean exists = switch (targetType) {
            case DECISION -> decisionRepository.existsById(targetId);
            case COMMENT -> commentRepository.existsById(targetId);
        };

        if (!exists) {
            throw ApiException.notFound("Reported content not found");
        }
    }

    private ReportResponse toResponse(Report report) {
        return new ReportResponse(
                report.getId(),
                report.getReporter().getId(),
                report.getTargetType(),
                report.getTargetId(),
                report.getReason(),
                report.getStatus(),
                report.getCreatedAt());
    }
}
