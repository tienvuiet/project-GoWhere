package com.gowhere.model.dto.response.auth;

import java.time.Instant;
import java.util.UUID;

public record SessionView(UUID id, String userAgent, Instant createdAt, Instant lastUsedAt, Instant expiresAt, String status, boolean current) {}