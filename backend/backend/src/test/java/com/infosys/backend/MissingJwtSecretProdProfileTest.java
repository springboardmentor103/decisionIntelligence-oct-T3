package com.infosys.backend;

import org.junit.jupiter.api.Test;
import org.springframework.boot.WebApplicationType;
import org.springframework.boot.builder.SpringApplicationBuilder;

import static org.assertj.core.api.Assertions.assertThatThrownBy;

class MissingJwtSecretProdProfileTest {

    @Test
    void contextFailsToStartWhenJwtSecretIsMissingInProdProfile() {
        assertThatThrownBy(() -> new SpringApplicationBuilder(BackendApplication.class)
                .profiles("prod")
                .web(WebApplicationType.NONE)
                .run("--app.jwt.secret="))
                .hasStackTraceContaining("APP_JWT_SECRET");
    }
}
