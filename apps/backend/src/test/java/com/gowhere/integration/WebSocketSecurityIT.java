package com.gowhere.integration;

import com.nimbusds.jose.jwk.source.ImmutableSecret;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.WebSocket;
import java.net.http.WebSocketHandshakeException;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.concurrent.CompletionStage;
import java.util.concurrent.ExecutionException;
import java.util.concurrent.LinkedBlockingQueue;
import java.util.concurrent.TimeUnit;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.security.oauth2.jwt.NimbusJwtEncoder;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT, properties = {
        "spring.autoconfigure.exclude=org.springframework.boot.autoconfigure.jdbc.DataSourceAutoConfiguration",
        "management.server.port=0",
        "management.endpoint.health.group.readiness.include=readinessState",
        "JWT_SECRET=AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=",
        "CORS_ALLOWED_ORIGINS=http://localhost:5173",
        "REDIS_PORT=1"
})
class WebSocketSecurityIT {
    private static final String ORIGIN = "http://localhost:5173";
    @LocalServerPort int port;
    @org.springframework.test.context.bean.override.mockito.MockitoBean com.gowhere.repository.IdentityRepository repository;
    @org.springframework.test.context.bean.override.mockito.MockitoBean com.gowhere.security.SessionAccess access;

    @org.junit.jupiter.api.BeforeEach
    void activeSession() {
        org.mockito.Mockito.when(access.active(org.mockito.ArgumentMatchers.any())).thenReturn(true);
    }

    @Test
    void rejectsAHandshakeFromAnUntrustedOrigin() throws Exception {
        try (var client = HttpClient.newHttpClient()) {
            assertThatThrownBy(() -> connect(client, "https://another.example", new Frames()))
                    .isInstanceOf(ExecutionException.class)
                    .hasCauseInstanceOf(WebSocketHandshakeException.class);
        }
    }

    @Test
    void requiresAuthenticationOnTheStompConnectFrame() throws Exception {
        try (var client = HttpClient.newHttpClient()) {
            var frames = new Frames();
            var socket = connect(client, ORIGIN, frames);
            try {
                socket.sendText("CONNECT\naccept-version:1.2\nhost:localhost\n\n\0", true).get(5, TimeUnit.SECONDS);
                assertThat(frames.next()).startsWith("ERROR");
            } finally {
                socket.abort();
            }
        }
    }

    @Test
    void authenticatesAndDeniesDirectSubscriptionToTheBrokerQueue() throws Exception {
        try (var client = HttpClient.newHttpClient()) {
            var frames = new Frames();
            var socket = connect(client, ORIGIN, frames);
            try {
                socket.sendText("CONNECT\naccept-version:1.2\nhost:localhost\nAuthorization:Bearer "
                        + token() + "\n\n\0", true).get(5, TimeUnit.SECONDS);
                assertThat(frames.next()).startsWith("CONNECTED");
                socket.sendText("SUBSCRIBE\nid:direct\ndestination:/queue/events\n\n\0", true)
                        .get(5, TimeUnit.SECONDS);
                assertThat(frames.next()).startsWith("ERROR");
            } finally {
                socket.abort();
            }
        }
    }

    @Test
    void admitsMemberSubscriptionButRejectsOtherGroups() throws Exception {
        var group = java.util.UUID.randomUUID();
        org.mockito.Mockito.when(access.member(org.mockito.ArgumentMatchers.any(), org.mockito.ArgumentMatchers.eq(group))).thenReturn(true);
        try (var client = HttpClient.newHttpClient()) {
            var frames = new Frames();
            var socket = connect(client, ORIGIN, frames);
            try {
                socket.sendText("CONNECT\naccept-version:1.2\nhost:localhost\nAuthorization:Bearer "
                        + token() + "\n\n\0", true).get(5, TimeUnit.SECONDS);
                assertThat(frames.next()).startsWith("CONNECTED");
                socket.sendText("SUBSCRIBE\nid:member\ndestination:/topic/groups/" + group + "/events\n\n\0", true).get(5, TimeUnit.SECONDS);
                socket.sendText("SUBSCRIBE\nid:other\ndestination:/topic/groups/" + java.util.UUID.randomUUID() + "/events\n\n\0", true).get(5, TimeUnit.SECONDS);
                assertThat(frames.next()).startsWith("ERROR");
                org.mockito.Mockito.verify(access, org.mockito.Mockito.timeout(3000)).member(org.mockito.ArgumentMatchers.any(), org.mockito.ArgumentMatchers.eq(group));
            } finally { socket.abort(); }
        }
    }

    private WebSocket connect(HttpClient client, String origin, Frames frames) throws Exception {
        return client.newWebSocketBuilder().connectTimeout(Duration.ofSeconds(5))
                .header("Origin", origin).subprotocols("v12.stomp")
                .buildAsync(URI.create("ws://localhost:" + port + "/ws"), frames).get(5, TimeUnit.SECONDS);
    }

    private static String token() {
        var now = Instant.now();
        var claims = JwtClaimsSet.builder().subject("user-21").issuer("gowhere")
                .audience(List.of("gowhere-web")).issuedAt(now).id("test").expiresAt(now.plusSeconds(90))
                .claim("authorities", List.of("ROLE_USER")).build();
        var encoder = new NimbusJwtEncoder(new ImmutableSecret<>(new byte[32]));
        return encoder.encode(JwtEncoderParameters.from(JwsHeader.with(MacAlgorithm.HS256).build(), claims)).getTokenValue();
    }

    private static final class Frames implements WebSocket.Listener {
        private final StringBuilder pending = new StringBuilder();
        private final LinkedBlockingQueue<String> complete = new LinkedBlockingQueue<>();

        @Override
        public CompletionStage<?> onText(WebSocket socket, CharSequence data, boolean last) {
            pending.append(data);
            if (last) {
                complete.add(pending.toString());
                pending.setLength(0);
            }
            socket.request(1);
            return null;
        }

        String next() throws InterruptedException {
            return complete.poll(5, TimeUnit.SECONDS);
        }
    }
}
