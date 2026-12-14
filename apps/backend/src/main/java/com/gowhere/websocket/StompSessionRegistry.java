package com.gowhere.websocket;

import io.micrometer.core.instrument.Gauge;
import io.micrometer.core.instrument.MeterRegistry;
import java.io.IOException;
import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ScheduledFuture;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.context.annotation.Profile;
import org.springframework.scheduling.TaskScheduler;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.CloseStatus;
import org.springframework.web.socket.WebSocketSession;

@Component
@Profile("!migrate")
public class StompSessionRegistry {
    private final Map<String, Session> sessions = new ConcurrentHashMap<>();
    private final TaskScheduler scheduler;

    public StompSessionRegistry(@Qualifier("stompScheduler") TaskScheduler scheduler, MeterRegistry metrics) {
        this.scheduler = scheduler;
        Gauge.builder("gowhere.websocket.connections", sessions,
                        current -> current.values().stream().filter(Session::isAuthenticated).count())
                .description("Authenticated WebSocket transport sessions").register(metrics);
    }

    public void opened(WebSocketSession transport) {
        var session = new Session(transport);
        sessions.put(transport.getId(), session);
        session.scheduleDeadline(Instant.now().plusSeconds(8), scheduler);
    }

    boolean authenticate(String sessionId, Jwt jwt) {
        var session = sessions.get(sessionId);
        return session != null && session.authenticate(jwt, scheduler);
    }

    public Jwt token(String sessionId) {
        var session = sessionId == null ? null : sessions.get(sessionId);
        return session == null ? null : session.token;
    }

    boolean isAuthenticated(String sessionId) {
        var session = sessions.get(sessionId);
        return session != null && session.isAuthenticated();
    }

    public void closed(String sessionId) {
        Session session = sessions.remove(sessionId);
        if (session != null) session.cancelDeadline();
    }

    private static final class Session {
        private final WebSocketSession transport;
        private ScheduledFuture<?> deadline;
        private Instant authenticatedUntil;
        private volatile Jwt token;
        private Instant closeAt;
        private boolean closed;

        Session(WebSocketSession transport) {
            this.transport = transport;
        }

        synchronized boolean authenticate(Jwt jwt, TaskScheduler scheduler) {
            var expiresAt = jwt.getExpiresAt();
            if (closed || authenticatedUntil != null || !expiresAt.isAfter(Instant.now())) return false;
            authenticatedUntil = expiresAt;
            token = jwt;
            scheduleDeadline(expiresAt, scheduler);
            return true;
        }

        synchronized boolean isAuthenticated() {
            return !closed && authenticatedUntil != null && authenticatedUntil.isAfter(Instant.now());
        }

        synchronized void scheduleDeadline(Instant at, TaskScheduler scheduler) {
            if (deadline != null) deadline.cancel(false);
            closeAt = at;
            deadline = scheduler.schedule(() -> expire(at), at);
        }

        synchronized void cancelDeadline() {
            closed = true;
            if (deadline != null) deadline.cancel(false);
        }

        private void expire(Instant scheduledAt) {
            synchronized (this) {
                if (closed || !scheduledAt.equals(closeAt)) return;
                closed = true;
            }
            try {
                transport.close(CloseStatus.POLICY_VIOLATION);
            } catch (IOException ignored) {
                // The transport callback removes the session when the socket closes.
            }
        }
    }
}
