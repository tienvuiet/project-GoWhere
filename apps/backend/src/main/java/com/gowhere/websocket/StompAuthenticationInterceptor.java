package com.gowhere.websocket;

import com.gowhere.security.SessionAccess;
import java.util.UUID;
import java.util.regex.Pattern;
import org.springframework.context.annotation.Profile;
import org.springframework.messaging.Message;
import org.springframework.messaging.MessageChannel;
import org.springframework.messaging.simp.stomp.StompCommand;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.messaging.support.ChannelInterceptor;
import org.springframework.messaging.support.MessageHeaderAccessor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtException;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.stereotype.Component;

@Component
@Profile("!migrate")
public class StompAuthenticationInterceptor implements ChannelInterceptor {
    private static final String USER_EVENTS = "/user/queue/events";
    private static final Pattern GROUP_EVENTS = Pattern.compile("/topic/groups/([0-9a-fA-F-]{36})/events");
    private final JwtDecoder decoder;
    private final JwtAuthenticationConverter converter;
    private final StompSessionRegistry sessions;
    private final SessionAccess access;

    public StompAuthenticationInterceptor(JwtDecoder decoder, JwtAuthenticationConverter converter,
            StompSessionRegistry sessions, SessionAccess access) {
        this.decoder = decoder;
        this.converter = converter;
        this.sessions = sessions;
        this.access = access;
    }

    @Override
    public Message<?> preSend(Message<?> message, MessageChannel channel) {
        var headers = MessageHeaderAccessor.getAccessor(message, StompHeaderAccessor.class);
        if (headers == null || headers.getCommand() == null) return message;

        StompCommand command = headers.getCommand();
        switch (command) {
            case CONNECT, STOMP -> authenticate(headers);
            case SUBSCRIBE -> {
                if (!(headers.getUser() instanceof JwtAuthenticationToken auth) || !sessions.isAuthenticated(headers.getSessionId())
                        || !(USER_EVENTS.equals(headers.getDestination()) ? access.active(auth.getToken())
                                : allowedGroup(auth.getToken(), headers.getDestination()))) {
                    throw new AccessDeniedException("STOMP subscription denied");
                }
            }
            case UNSUBSCRIBE, DISCONNECT -> { }
            default -> throw new AccessDeniedException("STOMP command denied");
        }
        return message;
    }

    private void authenticate(StompHeaderAccessor headers) {
        String authorization = headers.getFirstNativeHeader("Authorization");
        if (authorization == null || !authorization.startsWith("Bearer ")) {
            throw new AccessDeniedException("STOMP authentication required");
        }
        try {
            var jwt = decoder.decode(authorization.substring(7));
            var authentication = converter.convert(jwt);
            if (authentication == null || authentication.getAuthorities().isEmpty()
                    || !sessions.authenticate(headers.getSessionId(), jwt)) {
                throw new AccessDeniedException("STOMP authentication denied");
            }
            headers.setUser(authentication);
        } catch (JwtException | IllegalArgumentException exception) {
            throw new AccessDeniedException("STOMP authentication denied");
        }
    }

    public boolean allowedGroup(org.springframework.security.oauth2.jwt.Jwt jwt, String destination) {
        if (destination == null) return false;
        var match = GROUP_EVENTS.matcher(destination);
        if (!match.matches()) return false;
        try { return access.member(jwt, UUID.fromString(match.group(1))); }
        catch (IllegalArgumentException | org.springframework.dao.DataAccessException denied) { return false; }
    }
}
