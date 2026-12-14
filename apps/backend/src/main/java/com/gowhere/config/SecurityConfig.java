package com.gowhere.config;

import com.gowhere.security.ApiSecurityErrorHandler;
import com.gowhere.security.JwtProperties;
import com.gowhere.security.SessionAccess;
import com.nimbusds.jose.jwk.source.ImmutableSecret;
import java.util.Base64;
import java.util.List;
import java.util.Set;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.boot.actuate.autoconfigure.security.servlet.EndpointRequest;
import org.springframework.boot.actuate.health.HealthEndpoint;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Profile;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.core.DelegatingOAuth2TokenValidator;
import org.springframework.security.oauth2.core.OAuth2Error;
import org.springframework.security.oauth2.core.OAuth2TokenValidatorResult;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.NimbusJwtEncoder;
import org.springframework.security.oauth2.jwt.JwtValidators;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.csrf.CsrfFilter;
import org.springframework.web.filter.OncePerRequestFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

@Configuration
@Profile("!migrate")
@EnableMethodSecurity
@EnableConfigurationProperties({JwtProperties.class, AuthProperties.class})
public class SecurityConfig {
    private static final Set<String> ROLES = Set.of("ROLE_USER", "ROLE_MODERATOR", "ROLE_ADMIN");
    private static final Set<String> COOKIE_WRITES = Set.of("/api/v1/auth/register", "/api/v1/auth/login",
            "/api/v1/auth/refresh", "/api/v1/auth/logout");

    @Bean
    SecurityFilterChain securityFilterChain(HttpSecurity http, CorsConfigurationSource corsConfigurationSource,
            ApiSecurityErrorHandler errors, JwtAuthenticationConverter converter, AllowedOrigins origins) throws Exception {
        return http
                .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                // No session-backed CSRF tokens: cookie entry points require a non-simple header and reject foreign origins.
                .csrf(csrf -> csrf.requireCsrfProtectionMatcher(request -> false))
                .addFilterBefore(new OncePerRequestFilter() {
                    @Override
                    protected void doFilterInternal(jakarta.servlet.http.HttpServletRequest request,
                            jakarta.servlet.http.HttpServletResponse response, jakarta.servlet.FilterChain chain)
                            throws java.io.IOException, jakarta.servlet.ServletException {
                        if ("POST".equals(request.getMethod()) && COOKIE_WRITES.contains(request.getServletPath().isEmpty()
                                ? request.getRequestURI().substring(request.getContextPath().length()) : request.getServletPath())) {
                            var origin = request.getHeader("Origin");
                            if (!"1".equals(request.getHeader("X-GoWhere-CSRF")) || (origin != null && !origins.values().contains(origin))) {
                                errors.handle(request, response, new AccessDeniedException("CSRF protection"));
                                return;
                            }
                        }
                        chain.doFilter(request, response);
                    }
                }, CsrfFilter.class)
                .cors(cors -> cors.configurationSource(corsConfigurationSource))
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers(EndpointRequest.to(HealthEndpoint.class)).permitAll()
                        .requestMatchers(EndpointRequest.to("prometheus")).permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/v1/status", "/api/v1/openapi/identity.yaml", "/ws").permitAll()
                        .requestMatchers(HttpMethod.POST, COOKIE_WRITES.toArray(String[]::new)).permitAll()
                        .requestMatchers("/api/v1/admin/**").hasRole("ADMIN")
                        .requestMatchers("/api/v1/moderation/**").hasAnyRole("MODERATOR", "ADMIN")
                        .requestMatchers("/api/v1/**").hasAnyRole("USER", "MODERATOR", "ADMIN")
                        .anyRequest().denyAll())
                .exceptionHandling(config -> config.authenticationEntryPoint(errors).accessDeniedHandler(errors))
                .oauth2ResourceServer(server -> server.authenticationEntryPoint(errors).accessDeniedHandler(errors)
                        .bearerTokenResolver(request -> {
                            var path = request.getRequestURI().substring(request.getContextPath().length());
                            if ("POST".equals(request.getMethod()) && COOKIE_WRITES.contains(path) && !path.endsWith("/logout")) return null;
                            return new org.springframework.security.oauth2.server.resource.web.DefaultBearerTokenResolver().resolve(request);
                        })
                        .jwt(jwt -> jwt.jwtAuthenticationConverter(converter)))
                .build();
    }

    @Bean
    SecretKeySpec jwtSigningKey(JwtProperties properties) {
        byte[] secret;
        try {
            secret = Base64.getDecoder().decode(properties.secret());
        } catch (IllegalArgumentException exception) {
            throw new IllegalStateException("JWT_SECRET must be Base64 encoded");
        }
        if (secret.length < 32) throw new IllegalStateException("JWT_SECRET must decode to at least 32 bytes");

        return new SecretKeySpec(secret, "HmacSHA256");
    }

    @Bean
    JwtEncoder jwtEncoder(SecretKeySpec key) { return new NimbusJwtEncoder(new ImmutableSecret<>(key)); }

    @Bean
    org.springframework.security.crypto.password.PasswordEncoder passwordEncoder() {
        return new org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder(12);
    }

    @Bean
    JwtDecoder jwtDecoder(JwtProperties properties, SecretKeySpec key, SessionAccess sessions) {
        var decoder = NimbusJwtDecoder.withSecretKey(key)
                .macAlgorithm(MacAlgorithm.HS256).build();
        var defaults = JwtValidators.createDefaultWithIssuer(properties.issuer());
        decoder.setJwtValidator(new DelegatingOAuth2TokenValidator<>(defaults, jwt -> {
            if (jwt.getExpiresAt() != null && jwt.getExpiresAt().isAfter(java.time.Instant.now())
                    && jwt.getIssuedAt() != null && jwt.getId() != null
                    && jwt.getAudience() != null && jwt.getAudience().contains(properties.audience())
                    && sessions.active(jwt)) {
                return OAuth2TokenValidatorResult.success();
            }
            return OAuth2TokenValidatorResult.failure(new OAuth2Error("invalid_token", "Required token claims are invalid", null));
        }));
        return decoder;
    }

    @Bean
    JwtAuthenticationConverter jwtAuthenticationConverter() {
        var converter = new JwtAuthenticationConverter();
        converter.setJwtGrantedAuthoritiesConverter(jwt -> {
            if (!(jwt.getClaims().get("authorities") instanceof List<?> claims)) return List.of();
            return claims.stream().filter(String.class::isInstance).map(String.class::cast)
                    .filter(ROLES::contains).distinct()
                    .<GrantedAuthority>map(SimpleGrantedAuthority::new).toList();
        });
        return converter;
    }

    @Bean
    CorsConfigurationSource corsConfigurationSource(AllowedOrigins origins) {
        var cors = new CorsConfiguration();
        cors.setAllowedOrigins(origins.values());
        cors.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        cors.setAllowedHeaders(List.of("Authorization", "Content-Type", "Idempotency-Key", "X-Request-ID", "X-GoWhere-CSRF"));
        cors.setAllowCredentials(true);
        cors.setExposedHeaders(List.of("X-Request-ID"));
        cors.setMaxAge(600L);
        var source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/api/**", cors);
        return source;
    }
}
