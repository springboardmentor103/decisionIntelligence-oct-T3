
package com.infosys.backend;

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
    private List<String> tags;
    private long decisionCount;

    public CommunityDTO() {
    }

    public CommunityDTO(
            Long id,
            String name,
            String description,
            String category,
            Integer memberCount,
            Boolean isPublic,
            String iconName,
            String tags,
            long decisionCount) {

        this.id = id;
        this.name = name;
        this.description = description;
        this.category = category;
        this.memberCount = memberCount;
        this.isPublic = isPublic;
        this.iconName = iconName;
        this.decisionCount = decisionCount;

        this.tags = tags == null || tags.isBlank()
                ? List.of()
                : Arrays.stream(tags.split(","))
                        .map(String::trim)
                        .filter(tag -> !tag.isEmpty())
                        .toList();
    }

    public Long getId() { return id; }
    public String getName() { return name; }
    public String getDescription() { return description; }
    public String getCategory() { return category; }
    public Integer getMemberCount() { return memberCount; }
    public Boolean getIsPublic() { return isPublic; }
    public String getIconName() { return iconName; }
    public List<String> getTags() { return tags; }
    public long getDecisionCount() { return decisionCount; }

}
