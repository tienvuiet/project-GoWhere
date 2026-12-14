package com.gowhere.config;

import java.time.Duration;
import java.util.Set;
import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties("gowhere.auth")
public record AuthProperties(Duration accessExpiration, Duration refreshExpiration, Duration maxLifetime,
        boolean cookieSecure, String cookieSameSite) {
    public AuthProperties {
        if (!valid(accessExpiration, Duration.ofHours(1)) || !valid(refreshExpiration, Duration.ofDays(7))
                || !valid(maxLifetime, Duration.ofDays(30)) || !Set.of("Lax", "None", "Strict").contains(cookieSameSite)
                || (cookieSameSite.equals("None") && !cookieSecure)) {
            throw new IllegalArgumentException("Invalid GoWhere token lifetimes or cookie configuration");
        }
    }

    private static boolean valid(Duration value, Duration maximum) {
        return value != null && value.compareTo(Duration.ofSeconds(1)) >= 0 && value.compareTo(maximum) <= 0;
    }
}