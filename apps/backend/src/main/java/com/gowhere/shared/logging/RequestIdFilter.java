package com.gowhere.shared.logging;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.UUID;
import java.util.regex.Pattern;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.slf4j.MDC;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;
import org.springframework.web.servlet.HandlerMapping;

@Component
@Order(Ordered.HIGHEST_PRECEDENCE)
public class RequestIdFilter extends OncePerRequestFilter {
    public static final String HEADER = "X-Request-ID";
    public static final String KEY = "requestId";
    private static final Pattern VALID_ID = Pattern.compile("[a-zA-Z0-9._-]{1,64}");
    private static final Logger log = LoggerFactory.getLogger(RequestIdFilter.class);

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        String incoming = request.getHeader(HEADER);
        String requestId = incoming != null && VALID_ID.matcher(incoming).matches() ? incoming : UUID.randomUUID().toString();
        request.setAttribute(KEY, requestId);
        response.setHeader(HEADER, requestId);
        long started = System.nanoTime();
        try (var ignored = MDC.putCloseable(KEY, requestId)) {
            try {
                chain.doFilter(request, response);
            } finally {
                if (request.getRequestURI().startsWith("/api/")) {
                    Object route = request.getAttribute(HandlerMapping.BEST_MATCHING_PATTERN_ATTRIBUTE);
                    log.atInfo().addKeyValue("method", request.getMethod())
                            .addKeyValue("route", route == null ? "unmatched" : route)
                            .addKeyValue("status", response.getStatus())
                            .addKeyValue("durationMs", (System.nanoTime() - started) / 1_000_000)
                            .log("API request");
                }
            }
        }
    }
}
