
package com.infosys.backend;

import java.util.ArrayList;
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
    private final DecisionOptionRepository optionRepository;
    private final UserRepository userRepository;
    private final VoteRepository voteRepository;
    private final VoteService voteService;

    public CommunityService(
            CommunityRepository communityRepository,
            DecisionRepository decisionRepository,
            DecisionOptionRepository optionRepository,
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

    @Transactional(readOnly = true)
    public List<DecisionDTO> getDecisionsForCommunity(Long communityId) {

        List<Decision> decisions = decisionRepository
                .findByCommunity_IdAndVisibilityIgnoreCaseOrderByCreatedAtDesc(
                        communityId, "PUBLIC");

        return decisions.stream()
                .map(this::mapToDecisionDTO)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<DecisionDTO> getPublicDecisions(
            String category, String search) {

        List<Decision> decisions = decisionRepository
                .findByVisibilityIgnoreCaseOrderByCreatedAtDesc("PUBLIC");

        return decisions.stream()
                .filter(d -> {
                    if (category != null
                            && !category.equalsIgnoreCase("all")
                            && !category.trim().isEmpty()) {

                        String catName = d.getCategory() != null
                                ? d.getCategory().getName()
                                : (d.getCommunity() != null
                                    ? d.getCommunity().getCategory()
                                    : null);

                        if (catName == null
                                || !catName.equalsIgnoreCase(category.trim())) {
                            return false;
                        }
                    }

                    if (search != null && !search.trim().isEmpty()) {
                        String s = search.trim().toLowerCase();

                        boolean titleMatch = d.getTitle() != null
                                && d.getTitle().toLowerCase().contains(s);

                        boolean descMatch = d.getDescription() != null
                                && d.getDescription().toLowerCase().contains(s);

                        if (!titleMatch && !descMatch) {
                            return false;
                        }
                    }

                    return true;
                })
                .map(this::mapToDecisionDTO)
                .toList();
    }

    @Transactional
    public void castVote(Long decisionId, Long optionId) {
        castVotes(decisionId, List.of(optionId));
    }

    @Transactional
    public void castVotes(Long decisionId, List<Long> optionIds) {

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

        voteService.castVote(decisionId, user.getId(), optionIds);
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
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Decision not found"
            );
        }

        // Delegate to VoteService so the same voting rules apply across endpoints.
        return voteService.getMyVote(user.getId(), decisionId).optionIds();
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

    private DecisionDTO mapToDecisionDTO(Decision d) {

        DecisionDTO dto = new DecisionDTO();

        dto.setId(d.getId());
        dto.setTitle(d.getTitle());
        dto.setDescription(d.getDescription());
        // Null-safe status (develop fix) keeps community listings working for legacy rows.
        dto.setStatus(d.getStatus() != null ? d.getStatus().name() : "ACTIVE");
        dto.setIsPublic("PUBLIC".equalsIgnoreCase(d.getVisibility()));
        dto.setDeadline(d.getDeadline());
        dto.setCreatedAt(d.getCreatedAt());

        if (d.getCommunity() != null) {
            dto.setCommunityId(d.getCommunity().getId());
            dto.setCommunityName(d.getCommunity().getName());
            dto.setCategory(d.getCommunity().getCategory());
        }

        if (d.getCategory() != null) {
            dto.setCategory(d.getCategory().getName());
        }

        List<DecisionOption> options =
                optionRepository.findByDecisionIdOrderByIdAsc(d.getId());

        long total = voteRepository
                .countDistinctVotersByDecision_Id(d.getId());

        List<DecisionDTO.OptionItemDTO> optionDTOs = new ArrayList<>();

        for (DecisionOption option : options) {

            long count = voteRepository.countByOption_Id(option.getId());

            optionDTOs.add(new DecisionDTO.OptionItemDTO(
                    option.getId(),
                    option.getOptionText(),
                    (int) count
            ));
        }

        dto.setTotalVotes(total);
        dto.setOptions(optionDTOs);

        return dto;
    }
}
