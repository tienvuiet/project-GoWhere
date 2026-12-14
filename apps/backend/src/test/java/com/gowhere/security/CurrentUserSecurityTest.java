package com.gowhere.security;

import com.gowhere.config.AllowedOrigins;
import com.gowhere.config.SecurityConfig;
import com.gowhere.controller.CurrentUserController;
import com.gowhere.model.dto.response.auth.CurrentUser;
import com.gowhere.service.IdentityService;
import com.nimbusds.jose.jwk.source.ImmutableSecret;
import java.time.Instant;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.security.oauth2.jwt.NimbusJwtEncoder;
import org.springframework.test.web.servlet.MockMvc;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(controllers = CurrentUserController.class, properties = {
        "JWT_SECRET=AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=",
        "CORS_ALLOWED_ORIGINS=http://localhost:5173"
})
@Import({SecurityConfig.class, AllowedOrigins.class, ApiSecurityErrorHandler.class})
class CurrentUserSecurityTest {
    @Autowired MockMvc mvc;
    @org.springframework.test.context.bean.override.mockito.MockitoBean IdentityService identity;
    @org.springframework.test.context.bean.override.mockito.MockitoBean SessionAccess sessions;

    static final java.util.UUID USER = java.util.UUID.fromString("00000000-0000-0000-0000-000000000001");

    @org.junit.jupiter.api.BeforeEach
    void activeSession() {
        org.mockito.Mockito.when(sessions.active(org.mockito.ArgumentMatchers.any())).thenReturn(true);
        org.mockito.Mockito.when(identity.me(USER)).thenReturn(new CurrentUser(
                USER.toString(), List.of("USER"), "one@example.test", "one", "One", "ACTIVE"));
    }

    @Test
    void requiresBearerTokenAndReturnsRequestId() throws Exception {
        mvc.perform(get("/api/v1/auth/me").header("X-Request-ID", "security-test"))
                .andExpect(status().isUnauthorized())
                .andExpect(header().string("WWW-Authenticate", "Bearer"))
                .andExpect(jsonPath("$.error.requestId").value("security-test"));
    }

    @Test
    void requiresARecognizedRole() throws Exception {
        mvc.perform(get("/api/v1/auth/me").header("Authorization", "Bearer " + token("gowhere-web", "OTHER")))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.error.code").value("FORBIDDEN"));
    }

    @Test
    void rejectsWrongAudience() throws Exception {
        mvc.perform(get("/api/v1/auth/me").header("Authorization", "Bearer " + token("another-app", "USER")))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void rejectsAnExpiredToken() throws Exception {
        mvc.perform(get("/api/v1/auth/me").header("Authorization", "Bearer " + token("gowhere-web", "USER", Instant.now().minusSeconds(120))))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void returnsSubjectAndRoleFromVerifiedToken() throws Exception {
        mvc.perform(get("/api/v1/auth/me").header("Authorization", "Bearer " + token("gowhere-web", "USER")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.subject").value(USER.toString()))
                .andExpect(jsonPath("$.data.roles[0]").value("USER"));
    }

    private static String token(String audience, String role) {
        return token(audience, role, Instant.now());
    }

    private static String token(String audience, String role, Instant now) {
        var claims = JwtClaimsSet.builder().subject(USER.toString()).issuer("gowhere").id("test")
                .audience(List.of(audience)).issuedAt(now).expiresAt(now.plusSeconds(90))
                .claim("authorities", List.of("ROLE_" + role)).build();
        var encoder = new NimbusJwtEncoder(new ImmutableSecret<>(new byte[32]));
        return encoder.encode(JwtEncoderParameters.from(JwsHeader.with(MacAlgorithm.HS256).build(), claims)).getTokenValue();
    }
}
