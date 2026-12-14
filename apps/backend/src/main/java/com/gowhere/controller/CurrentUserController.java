package com.gowhere.controller;

import com.gowhere.model.dto.response.auth.CurrentUser;
import com.gowhere.service.IdentityService;
import com.gowhere.common.response.ApiResponse;
import java.util.UUID;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@org.springframework.context.annotation.Profile("!migrate")
public class CurrentUserController {
    private final IdentityService identity;

    public CurrentUserController(IdentityService identity) { this.identity = identity; }

    @GetMapping("/api/v1/auth/me")
    @PreAuthorize("hasAnyRole('USER', 'MODERATOR', 'ADMIN')")
    public ResponseEntity<ApiResponse<CurrentUser>> currentUser(JwtAuthenticationToken authentication) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore())
                .body(ApiResponse.success(identity.me(UUID.fromString(authentication.getName()))));
    }
}
