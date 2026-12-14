package com.gowhere.model.dto.response.auth;

import java.time.Instant;

public record AccessTokenResponse(String accessToken, String tokenType, Instant expiresAt) {
    @Override public String toString() { return "Access[credentials redacted]"; }
}