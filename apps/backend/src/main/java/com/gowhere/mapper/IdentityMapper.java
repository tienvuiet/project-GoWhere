package com.gowhere.mapper;

import com.gowhere.common.enums.UserRole;
import com.gowhere.model.dto.response.auth.CurrentUser;
import com.gowhere.model.dto.response.auth.SessionView;
import com.gowhere.repository.IdentityRepository.Account;
import com.gowhere.repository.IdentityRepository.Session;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

public final class IdentityMapper {
    private IdentityMapper() {}

    public static CurrentUser profile(Account account, List<UserRole> roles) {
        return new CurrentUser(account.id().toString(), roles.stream().map(UserRole::name).toList(),
                account.email(), account.username(), account.displayName(), account.status());
    }

    public static SessionView session(Session session, UUID current, Instant now) {
        return new SessionView(session.id(), session.userAgent(), session.createdAt(), session.lastUsedAt(), session.expiresAt(),
                session.revokedAt() != null ? "REVOKED" : session.active(now) ? "ACTIVE" : "EXPIRED", session.id().equals(current));
    }
}