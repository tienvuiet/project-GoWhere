package com.gowhere.modules.identity.api;

import com.gowhere.shared.security.AllowedOrigins;
import com.gowhere.shared.security.ApiSecurityErrorHandler;
import com.gowhere.shared.security.SecurityConfig;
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
    void returnsSubjectAndRoleFromVerifiedToken() throws Exception {
        mvc.perform(get("/api/v1/auth/me").header("Authorization", "Bearer " + token("gowhere-web", "USER")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.subject").value("user-21"))
                .andExpect(jsonPath("$.data.roles[0]").value("USER"));
    }

    private static String token(String audience, String role) {
        var now = Instant.now();
        var claims = JwtClaimsSet.builder().subject("user-21").issuer("gowhere")
                .audience(List.of(audience)).issuedAt(now).expiresAt(now.plusSeconds(90))
                .claim("roles", List.of(role)).build();
        var encoder = new NimbusJwtEncoder(new ImmutableSecret<>(new byte[32]));
        return encoder.encode(JwtEncoderParameters.from(JwsHeader.with(MacAlgorithm.HS256).build(), claims)).getTokenValue();
    }
}
