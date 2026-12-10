package com.gowhere.modules.identity.api;

import com.gowhere.modules.identity.application.CurrentUser;
import com.gowhere.shared.response.ApiResponse;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class CurrentUserController {
    @GetMapping("/api/v1/auth/me")
    @PreAuthorize("hasAnyRole('USER', 'ADMIN')")
    public ApiResponse<CurrentUser> currentUser(JwtAuthenticationToken authentication) {
        var roles = authentication.getAuthorities().stream()
                .map(GrantedAuthority::getAuthority)
                .filter(authority -> authority.startsWith("ROLE_"))
                .map(authority -> authority.substring("ROLE_".length()))
                .sorted()
                .toList();
        return ApiResponse.success(new CurrentUser(authentication.getName(), roles));
    }
}
