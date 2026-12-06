
package com.infosys.backend;

import jakarta.validation.constraints.NotBlank;

public class OptionRequest {

    @NotBlank(message = "Option text cannot be empty")
    private String optionText;

    private Long decisionId;

    public String getOptionText() {
        return optionText;
    }

    public void setOptionText(String optionText) {
        this.optionText = optionText;
    }

    public Long getDecisionId() {
        return decisionId;
    }

    public void setDecisionId(Long decisionId) {
        this.decisionId = decisionId;
    }
}
