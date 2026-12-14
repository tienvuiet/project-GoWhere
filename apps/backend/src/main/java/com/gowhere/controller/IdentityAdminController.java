package com.gowhere.controller;

import com.gowhere.service.IdentityService;
import com.gowhere.common.enums.UserRole;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.web.bind.annotation.*;

@RestController
@org.springframework.context.annotation.Profile("!migrate")
@RequestMapping("/api/v1/admin/users/{userId}")
@PreAuthorize("hasRole('ADMIN')")
public class IdentityAdminController {
    private final IdentityService identity;

    public IdentityAdminController(IdentityService identity) { this.identity = identity; }

    @PutMapping("/roles/{role}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void grant(@PathVariable UUID userId, @PathVariable UserRole role, JwtAuthenticationToken bearer) {
        identity.changeRole(AuthController.user(bearer), userId, role, true);
    }

    @DeleteMapping("/roles/{role}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void remove(@PathVariable UUID userId, @PathVariable UserRole role, JwtAuthenticationToken bearer) {
        identity.changeRole(AuthController.user(bearer), userId, role, false);
    }

    @PutMapping("/suspension")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void suspend(@PathVariable UUID userId, JwtAuthenticationToken bearer) {
        identity.suspend(AuthController.user(bearer), userId);
    }
}