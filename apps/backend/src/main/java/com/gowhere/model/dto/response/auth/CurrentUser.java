package com.gowhere.model.dto.response.auth;

import java.util.List;

public record CurrentUser(String subject, List<String> roles, String email, String username, String displayName, String status) {
    public CurrentUser {
        roles = List.copyOf(roles);
    }
}
