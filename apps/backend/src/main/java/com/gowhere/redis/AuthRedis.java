package com.gowhere.redis;

import com.gowhere.common.util.Sha256;
import com.gowhere.exception.AuthFailure;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.slf4j.LoggerFactory;
import org.springframework.context.annotation.Profile;
import org.springframework.dao.DataAccessException;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.data.redis.core.script.DefaultRedisScript;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionalEventListener;

@Component
@Profile("!migrate")
public class AuthRedis {
    private static final org.slf4j.Logger LOG = LoggerFactory.getLogger(AuthRedis.class);
    private static final DefaultRedisScript<Long> INCREMENT = new DefaultRedisScript<>("""
            local n = redis.call('INCR', KEYS[1]);
            if n == 1 or redis.call('PTTL', KEYS[1]) < 0 then redis.call('EXPIRE', KEYS[1], ARGV[1]); end;
            return n;
            """, Long.class);
    private final StringRedisTemplate redis;

    public AuthRedis(StringRedisTemplate redis) { this.redis = redis; }

    public void limit(String action, String type, String value, long maximum, long seconds) {
        Long count;
        try {
            count = redis.execute(INCREMENT, List.of("auth:" + action + ":attempts:" + type + ":" + Sha256.hex(value)),
                    Long.toString(seconds));
        } catch (DataAccessException e) {
            count = null;
        }
        if (count == null) throw new AuthFailure(HttpStatus.SERVICE_UNAVAILABLE, "AUTH_TEMPORARILY_UNAVAILABLE", "Try again later");
        if (count > maximum) throw new AuthFailure(HttpStatus.TOO_MANY_REQUESTS, "RATE_LIMITED", "Try again later");
    }

    public boolean sessionRevoked(UUID sid) {
        try { return Boolean.TRUE.equals(redis.hasKey("auth:session:revoked:" + sid)); }
        catch (DataAccessException e) { return false; }
    }

    @TransactionalEventListener
    public void committed(Revocation event) {
        var ttl = Duration.between(Instant.now(), event.expiry());
        if (ttl.isNegative() || ttl.isZero()) return;
        try { redis.opsForValue().set("auth:" + event.kind() + ":revoked:" + event.id(), "1", ttl); }
        catch (DataAccessException e) { LOG.warn("Auth revocation cache unavailable; PostgreSQL remains authoritative"); }
    }

    public record Revocation(String kind, String id, Instant expiry) {}
}