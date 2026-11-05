package com.infosys.backend.dto;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

public class DecisionDTO {
    private Long id;
    private String title;
    private String description;
    private Long communityId;
    private String communityName;
    private String category;
    private String status;
    private Boolean isPublic;
    private LocalDateTime deadline;
    private LocalDateTime createdAt;
    private long totalVotes;
    private List<OptionItemDTO> options = new ArrayList<>();

    public static class OptionItemDTO {
        private Long id;
        private String optionText;
        private int voteCount;

        public OptionItemDTO() {}
        public OptionItemDTO(Long id, String optionText, int voteCount) {
            this.id = id;
            this.optionText = optionText;
            this.voteCount = voteCount;
        }
        public Long getId() { return id; }
        public void setId(Long id) { this.id = id; }
        public String getOptionText() { return optionText; }
        public void setOptionText(String optionText) { this.optionText = optionText; }
        public int getVoteCount() { return voteCount; }
        public void setVoteCount(int voteCount) { this.voteCount = voteCount; }
    }

    public DecisionDTO() {}

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }

    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }

    public Long getCommunityId() { return communityId; }
    public void setCommunityId(Long communityId) { this.communityId = communityId; }

    public String getCommunityName() { return communityName; }
    public void setCommunityName(String communityName) { this.communityName = communityName; }

    public String getCategory() { return category; }
    public void setCategory(String category) { this.category = category; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }

    public Boolean getIsPublic() { return isPublic; }
    public void setIsPublic(Boolean isPublic) { this.isPublic = isPublic; }

    public LocalDateTime getDeadline() { return deadline; }
    public void setDeadline(LocalDateTime deadline) { this.deadline = deadline; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }

    public long getTotalVotes() { return totalVotes; }
    public void setTotalVotes(long totalVotes) { this.totalVotes = totalVotes; }

    public List<OptionItemDTO> getOptions() { return options; }
    public void setOptions(List<OptionItemDTO> options) { this.options = options; }
}
