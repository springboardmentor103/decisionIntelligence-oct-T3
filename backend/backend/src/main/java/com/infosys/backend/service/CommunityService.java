package com.infosys.backend.service;

import com.infosys.backend.User;
import com.infosys.backend.UserRepository;
import com.infosys.backend.dto.CommunityDTO;
import com.infosys.backend.dto.DecisionDTO;
import com.infosys.backend.entity.Community;
import com.infosys.backend.entity.Decision;
import com.infosys.backend.entity.Option;
import com.infosys.backend.entity.Vote;
import com.infosys.backend.exception.ResourceNotFoundException;
import com.infosys.backend.repository.CommunityRepository;
import com.infosys.backend.repository.DecisionRepository;
import com.infosys.backend.repository.OptionRepository;
import com.infosys.backend.repository.VoteRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Arrays;
import java.util.List;

@Service
public class CommunityService {

    public static final List<String> STANDARD_CATEGORIES = Arrays.asList(
            "Technology",
            "Career",
            "Education",
            "Travel",
            "Finance",
            "Lifestyle"
    );

    private final CommunityRepository communityRepository;
    private final DecisionRepository decisionRepository;
    private final OptionRepository optionRepository;
    private final VoteRepository voteRepository;
    private final UserRepository userRepository;

    public CommunityService(
            CommunityRepository communityRepository,
            DecisionRepository decisionRepository,
            OptionRepository optionRepository,
            VoteRepository voteRepository,
            UserRepository userRepository) {
        this.communityRepository = communityRepository;
        this.decisionRepository = decisionRepository;
        this.optionRepository = optionRepository;
        this.voteRepository = voteRepository;
        this.userRepository = userRepository;
    }

    @Transactional(readOnly = true)
    public List<CommunityDTO> getCommunities(String category, String search) {
        String catParam = (category != null && !category.equalsIgnoreCase("all") && !category.trim().isEmpty()) 
                ? category.trim() : null;
        String searchParam = (search != null && !search.trim().isEmpty()) 
                ? search.trim() : null;

        List<Community> communities = communityRepository.searchCommunities(catParam, searchParam);
        return communities.stream().map(c -> {
            long decisionCount = decisionRepository.findByCommunityIdAndIsPublicTrueOrderByCreatedAtDesc(c.getId()).size();
            return new CommunityDTO(
                    c.getId(),
                    c.getName(),
                    c.getDescription(),
                    c.getCategory(),
                    c.getMemberCount(),
                    c.getIsPublic(),
                    c.getIconName(),
                    c.getTags(),
                    decisionCount
            );
        }).toList();
    }

    @Transactional(readOnly = true)
    public List<String> getCategories() {
        return STANDARD_CATEGORIES;
    }

    @Transactional(readOnly = true)
    public CommunityDTO getCommunityById(Long id) {
        Community c = communityRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Community with ID " + id + " not found"));
        long decisionCount = decisionRepository.findByCommunityIdAndIsPublicTrueOrderByCreatedAtDesc(c.getId()).size();
        return new CommunityDTO(
                c.getId(),
                c.getName(),
                c.getDescription(),
                c.getCategory(),
                c.getMemberCount(),
                c.getIsPublic(),
                c.getIconName(),
                c.getTags(),
                decisionCount
        );
    }

    @Transactional(readOnly = true)
    public List<DecisionDTO> getDecisionsForCommunity(Long communityId) {
        List<Decision> decisions = decisionRepository.findByCommunityIdAndIsPublicTrueOrderByCreatedAtDesc(communityId);
        return decisions.stream().map(this::mapToDecisionDTO).toList();
    }

    @Transactional(readOnly = true)
    public List<DecisionDTO> getPublicDecisions(String category, String search) {
        String catParam = (category != null && !category.equalsIgnoreCase("all") && !category.trim().isEmpty()) 
                ? category.trim() : null;
        String searchParam = (search != null && !search.trim().isEmpty()) 
                ? search.trim() : null;

        List<Decision> decisions = decisionRepository.searchPublicDecisions(catParam, searchParam);
        return decisions.stream().map(this::mapToDecisionDTO).toList();
    }

    @Transactional
    public void castVote(Long decisionId, Long optionId, String userEmail) {
        Decision decision = decisionRepository.findById(decisionId)
                .orElseThrow(() -> new ResourceNotFoundException("Decision not found"));
        Option option = optionRepository.findById(optionId)
                .orElseThrow(() -> new ResourceNotFoundException("Option not found"));

        if (!option.getDecision().getId().equals(decision.getId())) {
            throw new IllegalArgumentException("Option does not belong to the given decision");
        }

        User user = null;
        if (userEmail != null) {
            user = userRepository.findByEmail(userEmail).orElse(null);
        }
        if (user == null) {
            // Fallback user for anonymous or test votes
            user = userRepository.findAll().stream().findFirst().orElseGet(() -> 
                userRepository.save(new User("Anonymous Voter", "voter@decisionhub.com", "voterpass"))
            );
        }

        // Check if vote already exists for user
        if (voteRepository.existsByDecisionIdAndUserId(decisionId, user.getId())) {
            throw new IllegalStateException("User has already voted on this decision");
        }

        Vote vote = new Vote(decision, option, user);
        voteRepository.save(vote);

        // Update Option voteCount tally (aligns with Bhanu's vote tally data model)
        int currentCount = option.getVoteCount() != null ? option.getVoteCount() : 0;
        option.setVoteCount(currentCount + 1);
        optionRepository.save(option);
    }

    private DecisionDTO mapToDecisionDTO(Decision d) {
        DecisionDTO dto = new DecisionDTO();
        dto.setId(d.getId());
        dto.setTitle(d.getTitle());
        dto.setDescription(d.getDescription());
        dto.setStatus(d.getStatus());
        dto.setIsPublic(d.getIsPublic());
        dto.setDeadline(d.getDeadline());
        dto.setCreatedAt(d.getCreatedAt());

        if (d.getCommunity() != null) {
            dto.setCommunityId(d.getCommunity().getId());
            dto.setCommunityName(d.getCommunity().getName());
            dto.setCategory(d.getCommunity().getCategory());
        }

        List<Option> opts = optionRepository.findByDecisionIdOrderByIdAsc(d.getId());
        long total = 0;
        List<DecisionDTO.OptionItemDTO> optDTOs = new java.util.ArrayList<>();
        for (Option opt : opts) {
            long votes = voteRepository.countVotesForOption(d.getId(), opt.getId());
            long count = votes > 0 ? votes : (opt.getVoteCount() != null ? opt.getVoteCount() : 0);
            total += count;
            optDTOs.add(new DecisionDTO.OptionItemDTO(opt.getId(), opt.getOptionText(), (int) count));
        }
        dto.setTotalVotes(total);
        dto.setOptions(optDTOs);
        return dto;
    }
}
