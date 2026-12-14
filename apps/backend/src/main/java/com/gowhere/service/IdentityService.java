package com.gowhere.service;

import com.gowhere.common.enums.UserRole;
import com.gowhere.model.dto.response.auth.CurrentUser;
import com.gowhere.model.dto.response.auth.SessionView;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

public interface IdentityService {
    CurrentUser register(String email, String username, String displayName, String password, String ip);
    Grant login(String email, String password, String ip, String agent);
    Grant refresh(String raw, String ip);
    void logout(String raw, UUID bearerUser, UUID bearerSession);
    void logoutAll(UUID user);
    List<SessionView> sessions(UUID user, UUID current);
    void revokeDevice(UUID user, UUID sid);
    CurrentUser me(UUID user);
    void changePassword(UUID user, String current, String replacement, String ip);
    void changeRole(UUID actor, UUID target, UserRole role, boolean grant);
    void suspend(UUID actor, UUID target);

    record Grant(String accessToken, String refreshToken, Instant accessExpiry, Instant refreshExpiry) {
        @Override public String toString() { return "Grant[credentials redacted]"; }
    }
}