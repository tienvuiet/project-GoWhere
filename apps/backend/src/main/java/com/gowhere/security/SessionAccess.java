package com.gowhere.security;

import com.gowhere.redis.AuthRedis;
import com.gowhere.repository.IdentityRepository;
import java.time.Instant;
import java.util.UUID;
import org.springframework.context.annotation.Profile;
import org.springframework.dao.DataAccessException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.stereotype.Component;

@Component
@Profile("!migrate")
public class SessionAccess {
    private final IdentityRepository repo;
    private final AuthRedis redis;

    public SessionAccess(IdentityRepository repo, AuthRedis redis) { this.repo = repo; this.redis = redis; }

    public boolean active(Jwt jwt) {
        try {
            UUID user = UUID.fromString(jwt.getSubject());
            UUID sid = UUID.fromString(jwt.getClaimAsString("sid"));
            var now = Instant.now();
            return jwt.getExpiresAt() != null && jwt.getExpiresAt().isAfter(now)
                    && !redis.sessionRevoked(sid) && repo.active(user, sid, now);
        } catch (NullPointerException | IllegalArgumentException | DataAccessException ignored) {
            return false;
        }
    }

    public boolean member(Jwt jwt, UUID group) {
        return active(jwt) && repo.member(UUID.fromString(jwt.getSubject()), group, false);
    }

    public void requireMember(UUID group) { require(group, false); }
    public void requireOwner(UUID group) { require(group, true); }

    private void require(UUID group, boolean owner) {
        if (!(SecurityContextHolder.getContext().getAuthentication() instanceof JwtAuthenticationToken auth)
                || !active(auth.getToken()) || !repo.member(UUID.fromString(auth.getName()), group, owner)) {
            throw new AccessDeniedException("Group access denied");
        }
    }
}