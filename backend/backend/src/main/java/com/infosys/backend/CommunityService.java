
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
    private final VoteService voteService;

    public CommunityService(
            CommunityRepository communityRepository,
            DecisionRepository decisionRepository,
            OptionRepository optionRepository,
            UserRepository userRepository,
            VoteRepository voteRepository,
            VoteService voteService) {

        this.communityRepository = communityRepository;
        this.decisionRepository = decisionRepository;
        this.optionRepository = optionRepository;
        this.userRepository = userRepository;
        this.voteRepository = voteRepository;
        this.voteService = voteService;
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

        voteService.castVote(user.getId(), decisionId, List.of(optionId));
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
