package com.gowhere.modules.identity.application;

import java.util.List;

public record CurrentUser(String subject, List<String> roles) {
    public CurrentUser {
        roles = List.copyOf(roles);
    }
}
