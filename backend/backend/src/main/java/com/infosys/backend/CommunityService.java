
package com.infosys.backend;

import java.time.LocalDateTime;
import java.util.Arrays;
import java.util.List;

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
    private final OptionRepository optionRepository;
    private final UserRepository userRepository;
    private final VoteRepository voteRepository;

    public CommunityService(
            CommunityRepository communityRepository,
            DecisionRepository decisionRepository,
            OptionRepository optionRepository,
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

        System.out.println("\n========== VOTE DEBUG START ==========");

        Authentication authentication =
                SecurityContextHolder.getContext().getAuthentication();

        System.out.println("VOTE DEBUG - Authentication object: "
                + authentication);

        if (authentication == null
                || !authentication.isAuthenticated()
                || "anonymousUser".equals(authentication.getPrincipal())) {

            System.out.println("VOTE DEBUG - Authentication failed");

            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Please log in to vote"
            );
        }

        String email = authentication.getName();

        System.out.println("VOTE DEBUG - Authenticated email: " + email);
        System.out.println("VOTE DEBUG - Principal: "
                + authentication.getPrincipal());
        System.out.println("VOTE DEBUG - Decision ID: " + decisionId);
        System.out.println("VOTE DEBUG - Option ID: " + optionId);

        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED,
                        "Authenticated user not found"
                ));

        System.out.println("VOTE DEBUG - Database user ID: " + user.getId());
        System.out.println("VOTE DEBUG - Database user email: "
                + user.getEmail());

        Decision decision = decisionRepository.findById(decisionId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Decision not found"
                ));

        if (decision.getStatus() == null
                || !decision.getStatus().equalsIgnoreCase("ACTIVE")) {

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

        Option option = optionRepository.findById(optionId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Option not found"
                ));

        if (!option.getDecision().getId().equals(decision.getId())) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Selected option does not belong to this decision"
            );
        }

        System.out.println("VOTE DEBUG - Checking duplicate vote...");
        System.out.println("VOTE DEBUG - Checking decision ID: "
                + decisionId);
        System.out.println("VOTE DEBUG - Checking user ID: "
                + user.getId());

        boolean alreadyVoted =
                voteRepository.existsByDecision_IdAndUser_Id(
                        decisionId,
                        user.getId()
                );

        System.out.println("VOTE DEBUG - Already voted: "
                + alreadyVoted);

        if (alreadyVoted) {

            System.out.println(
                    "VOTE DEBUG - Duplicate vote detected"
            );

            System.out.println("========== VOTE DEBUG END ==========\n");

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "You have already voted on this decision"
            );
        }

        Vote vote = new Vote(decision, option, user);
        voteRepository.save(vote);

        Integer currentVoteCount = option.getVoteCount();

        option.setVoteCount(
                currentVoteCount == null
                        ? 1
                        : currentVoteCount + 1
        );

        optionRepository.save(option);

        System.out.println("VOTE DEBUG - Vote saved successfully");
        System.out.println("========== VOTE DEBUG END ==========\n");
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
