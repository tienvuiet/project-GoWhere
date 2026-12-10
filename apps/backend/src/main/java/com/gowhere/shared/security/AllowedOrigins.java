package com.gowhere.shared.security;

import java.net.URI;
import java.util.Arrays;
import java.util.List;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Profile;
import org.springframework.core.env.Environment;
import org.springframework.core.env.Profiles;
import org.springframework.stereotype.Component;

@Component
@Profile("!migrate")
public class AllowedOrigins {
    private final List<String> values;

    public AllowedOrigins(@Value("${gowhere.cors-allowed-origins}") String origins, Environment environment) {
        boolean requireTls = environment.acceptsProfiles(Profiles.of("staging", "production"));
        values = Arrays.stream(origins.split(",")).map(String::trim).filter(origin -> !origin.isEmpty()).distinct().toList();
        if (values.isEmpty() || values.stream().anyMatch(origin -> !valid(origin, requireTls))) {
            throw new IllegalArgumentException("CORS_ALLOWED_ORIGINS must list explicit origins allowed for this environment");
        }
    }

    public List<String> values() {
        return values;
    }

    private static boolean valid(String value, boolean requireTls) {
        try {
            URI origin = URI.create(value);
            return origin.getHost() != null
                    && ("https".equals(origin.getScheme()) || (!requireTls && "http".equals(origin.getScheme())))
                    && origin.getRawUserInfo() == null && origin.getRawPath().isEmpty()
                    && origin.getRawQuery() == null && origin.getRawFragment() == null;
        } catch (IllegalArgumentException exception) {
            return false;
        }
    }
}
