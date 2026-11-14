
package com.infosys.backend;

import java.time.LocalDateTime;
import java.util.Arrays;
import java.util.HashSet;
import java.util.List;
import java.util.Objects;

import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import jakarta.persistence.criteria.Predicate;

@Service
public class CommunityService {

    private static final List<String> STANDARD_CATEGORIES = Arrays.asList(
            "Technology", "Career", "Education",
            "Travel", "Finance", "Lifestyle"
    );

    private final CommunityRepository communityRepository;
    private final DecisionRepository decisionRepository;
    private final DecisionOptionRepository optionRepository;
    private final UserRepository userRepository;
    private final VoteRepository voteRepository;

    public CommunityService(
            CommunityRepository communityRepository,
            DecisionRepository decisionRepository,
            DecisionOptionRepository optionRepository,
            UserRepository userRepository,
            VoteRepository voteRepository) {

        this.communityRepository = communityRepository;
        this.decisionRepository = decisionRepository;
        this.optionRepository = optionRepository;
        this.userRepository = userRepository;
        this.voteRepository = voteRepository;
    }

    @Transactional(readOnly = true)
    public List<String> getCategories() {
        return STANDARD_CATEGORIES;
    }

    @Transactional(readOnly = true)
    public List<CommunityDTO> getCommunities(
            String category, String search) {

        String categoryParam =
                (category != null
                        && !category.equalsIgnoreCase("all")
                        && !category.trim().isEmpty())
                        ? category.trim() : null;

        String searchParam =
                (search != null && !search.trim().isEmpty())
                        ? search.trim() : null;

        Specification<Community> specification = (root, query, cb) -> {

            Predicate conditions = cb.isTrue(root.get("isPublic"));

            if (categoryParam != null) {
                conditions = cb.and(
                        conditions,
                        cb.equal(
                                cb.lower(root.get("category")),
                                categoryParam.toLowerCase()
                        )
                );
            }

            if (searchParam != null) {
                String pattern = "%" + searchParam.toLowerCase() + "%";

                Predicate searchCondition = cb.or(
                        cb.like(cb.lower(root.get("name")), pattern),
                        cb.like(cb.lower(root.get("description")), pattern),
                        cb.like(cb.lower(root.get("tags")), pattern)
                );

                conditions = cb.and(conditions, searchCondition);
            }

            return conditions;
        };

        List<Community> communities = communityRepository.findAll(
                specification,
                Sort.by(
                        Sort.Order.desc("memberCount"),
                        Sort.Order.asc("name")
                )
        );

        return communities.stream()
                .map(this::mapToCommunityDTO)
                .toList();
    }

    @Transactional(readOnly = true)
    public CommunityDTO getCommunityById(Long id) {

        Community community = communityRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Community with ID " + id + " not found"
                ));

        return mapToCommunityDTO(community);
    }

    @Transactional
    public void castVote(Long decisionId, Long optionId) {
        castVotes(decisionId, List.of(optionId));
    }

    @Transactional
    public void castVotes(Long decisionId, List<Long> optionIds) {
        if (optionIds == null || optionIds.isEmpty()
                || optionIds.stream().anyMatch(Objects::isNull)
                || new HashSet<>(optionIds).size() != optionIds.size()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Select one or more valid options"
            );
        }

        Authentication authentication =
                SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null
                || !authentication.isAuthenticated()
                || "anonymousUser".equals(authentication.getPrincipal())) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Please log in to vote"
            );
        }

        String email = authentication.getName();
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED,
                        "Authenticated user not found"
                ));
        Decision decision = decisionRepository.findById(decisionId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Decision not found"
                ));

        if (decision.getChoiceType() != ChoiceType.MULTIPLE && optionIds.size() != 1) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Select exactly one option for this decision"
            );
        }

        if (decision.getStatus() != DecisionStatus.ACTIVE) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Voting is closed for this decision"
            );
        }

        if (decision.getDeadline() != null
                && LocalDateTime.now().isAfter(decision.getDeadline())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Voting deadline has passed"
            );
        }

        if (voteRepository.existsByDecision_IdAndUser_Id(decisionId, user.getId())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "You have already voted on this decision"
            );
        }

        List<DecisionOption> options = optionIds.stream()
                .map(optionId -> optionRepository.findById(optionId)
                        .orElseThrow(() -> new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Option not found"
                        )))
                .toList();

        if (options.stream().anyMatch(option -> !option.getDecision().getId().equals(decision.getId()))) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Selected option does not belong to this decision"
            );
        }

        voteRepository.saveAll(options.stream()
                .map(option -> new Vote(user, decision, option))
                .toList());
        options.forEach(DecisionOption::incrementVoteCount);
        optionRepository.saveAll(options);
    }

    @Transactional(readOnly = true)
    public List<Long> getMyVoteOptionIds(Long decisionId) {
        Authentication authentication =
                SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null
                || !authentication.isAuthenticated()
                || "anonymousUser".equals(authentication.getPrincipal())) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Please log in to view your vote"
            );
        }

        User user = userRepository.findByEmail(authentication.getName())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED,
                        "Authenticated user not found"
                ));
        if (!decisionRepository.existsById(decisionId)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Decision not found");
        }

        return voteRepository.findAllByDecision_IdAndUser_IdOrderByIdAsc(decisionId, user.getId()).stream()
                .map(vote -> vote.getOption().getId())
                .toList();
    }

    private CommunityDTO mapToCommunityDTO(Community community) {

        long decisionCount =
                decisionRepository.countByCommunity_IdAndVisibilityIgnoreCase(
                        community.getId(),
                        "PUBLIC"
                );

        return new CommunityDTO(
                community.getId(),
                community.getName(),
                community.getDescription(),
                community.getCategory(),
                community.getMemberCount(),
                community.getIsPublic(),
                community.getIconName(),
                community.getTags(),
                decisionCount
        );
    }
}
