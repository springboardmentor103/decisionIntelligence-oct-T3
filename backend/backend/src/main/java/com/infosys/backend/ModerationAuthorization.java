package com.infosys.backend;

import java.util.Set;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.stereotype.Component;

@Component
public class ModerationAuthorization {

    private static final Set<String> MODERATION_ROLES =
            Set.of("ROLE_ADMIN", "ROLE_MODERATOR");

    public boolean isModerator(UserPrincipal principal) {
        if (principal == null) {
            return false;
        }

        return principal.getAuthorities().stream()
                .map(GrantedAuthority::getAuthority)
                .anyMatch(MODERATION_ROLES::contains);
    }

    public void requireModerator(UserPrincipal principal) {
        if (!isModerator(principal)) {
            throw new ApiException(
                    HttpStatus.FORBIDDEN,
                    "Administrator or moderator role required");
        }
    }

    public Long requireUserId(UserPrincipal principal) {
        if (principal == null || principal.getId() == null) {
            throw ApiException.unauthorized("Unauthorized");
        }
        return principal.getId();
    }
}
