package com.gowhere.integration;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.gowhere.security.SessionAccess;
import jakarta.servlet.http.Cookie;
import java.time.Instant;
import java.util.UUID;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.testcontainers.containers.GenericContainer;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.utility.DockerImageName;
import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@Testcontainers
@SpringBootTest(properties = {"JWT_SECRET=AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=",
        "CORS_ALLOWED_ORIGINS=http://localhost:5173", "COOKIE_SECURE=false", "spring.data.redis.timeout=500ms",
        "spring.data.redis.connect-timeout=500ms"})
@AutoConfigureMockMvc
class IdentityIT {
    private static final String AUTH = "/api/v1/auth";
    private static final String PASSWORD = "a-test-password-123!";
    private static final String EMAIL = "identity@example.test";
    @Container static final PostgreSQLContainer<?> DB = new PostgreSQLContainer<>(DockerImageName.parse(
            "postgis/postgis@sha256:1ac10b2551ba84ae05db8e7da477afcd0a3fede99bcb7705da2ee157390cb095")
            .asCompatibleSubstituteFor("postgres")).withInitScript("fixtures/identity-existing-schema.sql");
    @Container static final GenericContainer<?> REDIS = new GenericContainer<>(DockerImageName.parse("redis:7.4.9-alpine")).withExposedPorts(6379);

    @DynamicPropertySource static void properties(DynamicPropertyRegistry registry) {
        registry.add("DATABASE_URL", DB::getJdbcUrl);
        registry.add("DATABASE_USERNAME", DB::getUsername);
        registry.add("DATABASE_PASSWORD", DB::getPassword);
        registry.add("REDIS_HOST", REDIS::getHost);
        registry.add("REDIS_PORT", () -> REDIS.getMappedPort(6379));
    }

    @Autowired MockMvc mvc;
    @Autowired ObjectMapper json;
    @Autowired JdbcTemplate db;
    @Autowired JwtDecoder decoder;
    @Autowired JwtEncoder encoder;
    @Autowired StringRedisTemplate redis;
    @Autowired PasswordEncoder passwords;
    @Autowired SessionAccess sessions;

    @Test void accountLifecycleUsesDatabaseAsAuthority() throws Exception {
        var registration = "{\"email\":\"Identity@Example.Test\",\"username\":\"Identity_One\",\"displayName\":\" Nguyễn Thị An \",\"password\":\"" + PASSWORD + "\"}";
        mvc.perform(write("/register").contentType("application/json").content(registration.replace("}", ",\"role\":\"ADMIN\"}")))
                .andExpect(status().isBadRequest());
        var created = mvc.perform(write("/register").contentType("application/json").content(registration))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.data.roles[0]").value("USER"))
                .andExpect(jsonPath("$.data.displayName").value("Nguyễn Thị An"))
                .andExpect(jsonPath("$.data.passwordHash").doesNotExist()).andReturn();
        UUID user = UUID.fromString(data(created, "subject"));
        assertThat(passwords.matches(PASSWORD, db.queryForObject("select password_hash from public.users where id=?", String.class, user))).isTrue();
        mvc.perform(write("/register").contentType("application/json").content(registration.replace("Identity_One", "OtherName")))
                .andExpect(status().isConflict());
        mvc.perform(loginRequest("wrong password")).andExpect(status().isUnauthorized()).andExpect(jsonPath("$.error.code").value("INVALID_CREDENTIALS"));
        var first = login();
        var second = login();
        assertThat(first.sid()).isNotEqualTo(second.sid());
        mvc.perform(get(AUTH + "/me").header("Authorization", first.bearer())).andExpect(status().isOk())
                .andExpect(jsonPath("$.data.displayName").value("Nguyễn Thị An"))
                .andExpect(jsonPath("$.data.username").value("identity_one"));
        mvc.perform(get(AUTH + "/me").header("Authorization", "Bearer invalid")).andExpect(status().isUnauthorized());
        mvc.perform(put("/api/v1/admin/users/{id}/roles/ADMIN", user).header("Authorization", first.bearer())).andExpect(status().isForbidden());
        mvc.perform(post(AUTH + "/refresh").cookie(first.cookie())).andExpect(status().isForbidden());
        mvc.perform(write("/refresh").header("Origin", "https://untrusted.example").cookie(first.cookie())).andExpect(status().isForbidden());

        var rotated = issued(mvc.perform(write("/refresh").cookie(first.cookie())).andExpect(status().isOk()).andReturn());
        assertThat(rotated.cookie().getValue()).isNotEqualTo(first.cookie().getValue());
        assertThat(rotated.sid()).isEqualTo(first.sid());
        assertThat(db.queryForObject("select count(*) from public.refresh_tokens where session_id=? and replaced_by_token_id is not null", Integer.class, first.sid())).isOne();
        mvc.perform(write("/refresh").cookie(first.cookie())).andExpect(status().isUnauthorized());
        mvc.perform(write("/refresh").cookie(rotated.cookie())).andExpect(status().isUnauthorized());
        mvc.perform(get(AUTH + "/me").header("Authorization", rotated.bearer())).andExpect(status().isUnauthorized());
        assertThat(redis.hasKey("auth:session:revoked:" + first.sid())).isTrue();
        mvc.perform(get(AUTH + "/sessions").header("Authorization", second.bearer())).andExpect(status().isOk());

        var race = login();
        try (var executor = Executors.newFixedThreadPool(2)) {
            var start = new CountDownLatch(1);
            java.util.concurrent.Callable<Integer> call = () -> {
                start.await();
                return mvc.perform(write("/refresh").cookie(race.cookie())).andReturn().getResponse().getStatus();
            };
            var a = executor.submit(call); var b = executor.submit(call); start.countDown();
            assertThat(java.util.List.of(a.get(10, TimeUnit.SECONDS), b.get(10, TimeUnit.SECONDS))).containsExactlyInAnyOrder(200,401);
        }
        mvc.perform(get(AUTH + "/me").header("Authorization", race.bearer())).andExpect(status().isUnauthorized());

        var expires = login();
        db.update("update public.refresh_tokens set issued_at=now()-interval '2 days',expires_at=now()-interval '1 day' where session_id=?", expires.sid());
        mvc.perform(write("/refresh").cookie(expires.cookie())).andExpect(status().isUnauthorized());

        var unrelated = UUID.randomUUID();
        UUID group = UUID.randomUUID();
        db.update("insert into public.group_members values(?,?,'OWNER','ACTIVE')", user, group);
        assertThat(sessions.member(decoder.decode(second.bearer().substring(7)), group)).isTrue();
        assertThat(sessions.member(decoder.decode(second.bearer().substring(7)), unrelated)).isFalse();
        var jwt = decoder.decode(second.bearer().substring(7));
        var context = org.springframework.security.core.context.SecurityContextHolder.getContext();
        context.setAuthentication(new org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken(jwt));
        try {
            sessions.requireOwner(group);
            org.assertj.core.api.Assertions.assertThatThrownBy(() -> sessions.requireMember(unrelated))
                    .isInstanceOf(org.springframework.security.access.AccessDeniedException.class);
            db.update("update public.group_members set role='MEMBER' where group_id=? and user_id=?", group, user);
            sessions.requireMember(group);
            org.assertj.core.api.Assertions.assertThatThrownBy(() -> sessions.requireOwner(group))
                    .isInstanceOf(org.springframework.security.access.AccessDeniedException.class);
        } finally { org.springframework.security.core.context.SecurityContextHolder.clearContext(); }
        var device = login();
        var otherUser = UUID.randomUUID();
        db.update("insert into public.users(id,email,username,display_name,password_hash,status) values(?,?,?,?,?,'ACTIVE')",
                otherUser,"other@example.test","other_user","Other",passwords.encode(PASSWORD));
        db.update("insert into public.user_roles values(?,'USER')", otherUser);
        var other = issued(mvc.perform(write("/login").contentType("application/json")
                .content("{\"email\":\"other@example.test\",\"password\":\"" + PASSWORD + "\"}"))
                .andExpect(status().isOk()).andReturn());
        mvc.perform(delete(AUTH + "/sessions/{id}", device.sid()).header("Authorization", other.bearer())).andExpect(status().isNotFound());
        mvc.perform(delete(AUTH + "/sessions/{id}", device.sid()).header("Authorization", second.bearer())).andExpect(status().isNoContent());
        mvc.perform(write("/refresh").cookie(device.cookie())).andExpect(status().isUnauthorized());
        var single = login();
        mvc.perform(write("/logout").header("Authorization", single.bearer()).cookie(single.cookie()))
                .andExpect(status().isNoContent()).andExpect(cookie().maxAge("gowhere_refresh", 0));
        assertLoggedOut(single);

        // A rejected bearer never reaches the controller. Retry only with the refresh cookie.
        var idle = login();
        var expiredClaims = JwtClaimsSet.builder().claims(claims -> claims.putAll(
                decoder.decode(idle.bearer().substring(7)).getClaims()))
                .issuedAt(Instant.now().minusSeconds(900)).expiresAt(Instant.now().minusSeconds(120)).build();
        var expired = encoder.encode(JwtEncoderParameters.from(
                JwsHeader.with(MacAlgorithm.HS256).build(), expiredClaims)).getTokenValue();
        mvc.perform(write("/logout").header("Authorization", "Bearer " + expired).cookie(idle.cookie()))
                .andExpect(status().isUnauthorized()).andExpect(cookie().doesNotExist("gowhere_refresh"));
        mvc.perform(get(AUTH + "/me").header("Authorization", idle.bearer())).andExpect(status().isOk());
        mvc.perform(write("/logout").cookie(idle.cookie()))
                .andExpect(status().isNoContent()).andExpect(cookie().maxAge("gowhere_refresh", 0))
                .andExpect(cookie().path("gowhere_refresh", AUTH));
        assertLoggedOut(idle);
        mvc.perform(get(AUTH + "/me").header("Authorization", second.bearer())).andExpect(status().isOk());
        mvc.perform(write("/logout-all").header("Authorization", second.bearer())).andExpect(status().isNoContent());

        // Kill the cache only after all Redis-backed issuance checks in this test.
        REDIS.stop();
        mvc.perform(get(AUTH + "/me").header("Authorization", second.bearer())).andExpect(status().isUnauthorized());
        mvc.perform(loginRequest(PASSWORD)).andExpect(status().isServiceUnavailable());
    }

    private void assertLoggedOut(Issued issued) throws Exception {
        assertThat(db.queryForObject("select revoke_reason from public.user_sessions where id=?",
                String.class, issued.sid())).isEqualTo("LOGOUT");
        assertThat(db.queryForObject("select count(*) from public.refresh_tokens where session_id=? and revoked_at is null",
                Integer.class, issued.sid())).isZero();
        mvc.perform(get(AUTH + "/me").header("Authorization", issued.bearer())).andExpect(status().isUnauthorized());
        mvc.perform(write("/refresh").cookie(issued.cookie())).andExpect(status().isUnauthorized());
    }

    private MockHttpServletRequestBuilder write(String path) { return post(AUTH + path).header("X-GoWhere-CSRF", "1"); }
    private MockHttpServletRequestBuilder loginRequest(String password) {
        return write("/login").contentType("application/json").content("{\"email\":\"" + EMAIL + "\",\"password\":\"" + password + "\"}");
    }
    private Issued login() throws Exception {
        return issued(mvc.perform(loginRequest(PASSWORD)).andExpect(status().isOk())
                .andExpect(cookie().httpOnly("gowhere_refresh", true)).andExpect(jsonPath("$.data.refreshToken").doesNotExist()).andReturn());
    }
    private Issued issued(MvcResult result) throws Exception {
        String token = data(result, "accessToken");
        var jwt = decoder.decode(token);
        assertThat(jwt.getExpiresAt()).isAfter(Instant.now());
        var refresh = result.getResponse().getCookie("gowhere_refresh");
        assertThat(refresh.getValue()).hasSize(43);
        return new Issued("Bearer " + token, refresh, UUID.fromString(jwt.getClaimAsString("sid")));
    }
    private String data(MvcResult result, String field) throws Exception {
        return json.readTree(result.getResponse().getContentAsByteArray()).path("data").path(field).asText();
    }
    private record Issued(String bearer, Cookie cookie, UUID sid) {}
}
