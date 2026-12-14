package com.gowhere.controller;

import com.gowhere.common.response.ApiResponse;
import com.gowhere.config.AuthProperties;
import com.gowhere.filter.RequestIdFilter;
import com.gowhere.model.dto.request.auth.ChangePasswordRequest;
import com.gowhere.model.dto.request.auth.LoginRequest;
import com.gowhere.model.dto.request.auth.RegisterRequest;
import com.gowhere.model.dto.response.auth.AccessTokenResponse;
import com.gowhere.model.dto.response.auth.CurrentUser;
import com.gowhere.model.dto.response.auth.SessionView;
import com.gowhere.service.IdentityService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.springframework.http.*;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.web.bind.annotation.*;

@RestController
@org.springframework.context.annotation.Profile("!migrate")
@RequestMapping("/api/v1/auth")
public class AuthController {
    private static final String COOKIE = "gowhere_refresh";
    private static final String COOKIE_PATH = "/api/v1/auth";
    private final IdentityService identity;
    private final AuthProperties config;

    public AuthController(IdentityService identity, AuthProperties config) {
        this.identity = identity; this.config = config;
    }

    @PostMapping(value = "/register", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<ApiResponse<CurrentUser>> register(@RequestBody @Valid RegisterRequest body, HttpServletRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).cacheControl(CacheControl.noStore())
                .body(ApiResponse.success(identity.register(body.email(), body.username(), body.displayName(), body.password(), request.getRemoteAddr())));
    }

    @PostMapping(value = "/login", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<ApiResponse<AccessTokenResponse>> login(@RequestBody @Valid LoginRequest body, HttpServletRequest request) {
        return tokens(identity.login(body.email(), body.password(), request.getRemoteAddr(), request.getHeader("User-Agent")));
    }

    @PostMapping("/refresh")
    public ResponseEntity<ApiResponse<?>> refresh(@CookieValue(name = COOKIE, required = false) String refresh,
            HttpServletRequest request) {
        var grant = identity.refresh(refresh, request.getRemoteAddr());
        if (grant == null) return ResponseEntity.status(401).cacheControl(CacheControl.noStore())
                .header(HttpHeaders.SET_COOKIE, cookie("", Duration.ZERO))
                .body(ApiResponse.failure("INVALID_REFRESH_TOKEN", "Invalid refresh token",
                        (String) request.getAttribute(RequestIdFilter.KEY), java.util.Map.of()));
        var response = tokens(grant);
        return new ResponseEntity<>(response.getBody(), response.getHeaders(), response.getStatusCode());
    }

    @PostMapping("/logout")
    public ResponseEntity<Void> logout(@CookieValue(name = COOKIE, required = false) String refresh, JwtAuthenticationToken bearer) {
        identity.logout(refresh, bearer == null ? null : user(bearer), bearer == null ? null : sid(bearer));
        return cleared();
    }

    @PostMapping("/logout-all")
    public ResponseEntity<Void> logoutAll(JwtAuthenticationToken bearer) {
        identity.logoutAll(user(bearer));
        return cleared();
    }

    @GetMapping("/sessions")
    public ResponseEntity<ApiResponse<List<SessionView>>> sessions(JwtAuthenticationToken bearer) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(ApiResponse.success(identity.sessions(user(bearer), sid(bearer))));
    }

    @DeleteMapping("/sessions/{sessionId}")
    public ResponseEntity<Void> revoke(@PathVariable UUID sessionId, JwtAuthenticationToken bearer) {
        identity.revokeDevice(user(bearer), sessionId);
        return sessionId.equals(sid(bearer)) ? cleared() : ResponseEntity.noContent().build();
    }

    @PostMapping(value = "/password", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<Void> changePassword(@RequestBody @Valid ChangePasswordRequest body, JwtAuthenticationToken bearer, HttpServletRequest request) {
        identity.changePassword(user(bearer), body.currentPassword(), body.newPassword(), request.getRemoteAddr());
        return cleared();
    }

    private ResponseEntity<ApiResponse<AccessTokenResponse>> tokens(IdentityService.Grant grant) {
        var ttl = Duration.between(Instant.now(), grant.refreshExpiry());
        return ResponseEntity.ok().cacheControl(CacheControl.noStore())
                .header(HttpHeaders.SET_COOKIE, cookie(grant.refreshToken(), ttl.isNegative() ? Duration.ZERO : ttl))
                .body(ApiResponse.success(new AccessTokenResponse(grant.accessToken(), "Bearer", grant.accessExpiry())));
    }

    private ResponseEntity<Void> cleared() {
        return ResponseEntity.noContent().cacheControl(CacheControl.noStore()).header(HttpHeaders.SET_COOKIE, cookie("", Duration.ZERO)).build();
    }

    private String cookie(String value, Duration maxAge) {
        return ResponseCookie.from(COOKIE, value).httpOnly(true).secure(config.cookieSecure()).sameSite(config.cookieSameSite())
                .path(COOKIE_PATH).maxAge(maxAge).build().toString();
    }

    static UUID user(JwtAuthenticationToken bearer) { return UUID.fromString(bearer.getName()); }
    private static UUID sid(JwtAuthenticationToken bearer) { return UUID.fromString(bearer.getToken().getClaimAsString("sid")); }

}