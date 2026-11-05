package com.infosys.backend.dto;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

public class CommunityDTO {
    private Long id;
    private String name;
    private String description;
    private String category;
    private Integer memberCount;
    private Boolean isPublic;
    private String iconName;
    private List<String> tags = new ArrayList<>();
    private long decisionCount;

    public CommunityDTO() {}

    public CommunityDTO(Long id, String name, String description, String category, Integer memberCount, Boolean isPublic, String iconName, String tagsString, long decisionCount) {
        this.id = id;
        this.name = name;
        this.description = description;
        this.category = category;
        this.memberCount = memberCount;
        this.isPublic = isPublic;
        this.iconName = iconName;
        this.decisionCount = decisionCount;
        if (tagsString != null && !tagsString.trim().isEmpty()) {
            this.tags = Arrays.stream(tagsString.split(","))
                    .map(String::trim)
                    .filter(t -> !t.isEmpty())
                    .toList();
        }
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }

    public String getCategory() { return category; }
    public void setCategory(String category) { this.category = category; }

    public Integer getMemberCount() { return memberCount; }
    public void setMemberCount(Integer memberCount) { this.memberCount = memberCount; }

    public Boolean getIsPublic() { return isPublic; }
    public void setIsPublic(Boolean isPublic) { this.isPublic = isPublic; }

    public String getIconName() { return iconName; }
    public void setIconName(String iconName) { this.iconName = iconName; }

    public List<String> getTags() { return tags; }
    public void setTags(List<String> tags) { this.tags = tags; }

    public long getDecisionCount() { return decisionCount; }
    public void setDecisionCount(long decisionCount) { this.decisionCount = decisionCount; }
}
