package com.gowhere.config;

import com.gowhere.security.SessionAccess;
import com.gowhere.websocket.StompAuthenticationInterceptor;
import com.gowhere.websocket.StompSessionRegistry;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Profile;
import org.springframework.messaging.simp.config.ChannelRegistration;
import org.springframework.messaging.simp.config.MessageBrokerRegistry;
import org.springframework.scheduling.TaskScheduler;
import org.springframework.scheduling.concurrent.ThreadPoolTaskScheduler;
import org.springframework.web.socket.CloseStatus;
import org.springframework.web.socket.WebSocketSession;
import org.springframework.web.socket.config.annotation.EnableWebSocketMessageBroker;
import org.springframework.web.socket.config.annotation.StompEndpointRegistry;
import org.springframework.web.socket.config.annotation.WebSocketMessageBrokerConfigurer;
import org.springframework.web.socket.config.annotation.WebSocketTransportRegistration;
import org.springframework.web.socket.handler.WebSocketHandlerDecorator;

@Configuration
@Profile("!migrate")
@EnableWebSocketMessageBroker
public class WebSocketConfig implements WebSocketMessageBrokerConfigurer {
    private final AllowedOrigins origins;
    private final StompAuthenticationInterceptor authentication;
    private final StompSessionRegistry sessions;
    private final TaskScheduler scheduler;
    private final SessionAccess access;

    public WebSocketConfig(AllowedOrigins origins, StompAuthenticationInterceptor authentication,
            StompSessionRegistry sessions, @Qualifier("stompScheduler") TaskScheduler scheduler, SessionAccess access) {
        this.origins = origins;
        this.authentication = authentication;
        this.sessions = sessions;
        this.scheduler = scheduler;
        this.access = access;
    }

    @Bean
    static ThreadPoolTaskScheduler stompScheduler() {
        var scheduler = new ThreadPoolTaskScheduler();
        scheduler.setPoolSize(2);
        scheduler.setThreadNamePrefix("stomp-");
        scheduler.setRemoveOnCancelPolicy(true);
        return scheduler;
    }

    @Override
    public void registerStompEndpoints(StompEndpointRegistry registry) {
        registry.addEndpoint("/ws").setAllowedOrigins(origins.values().toArray(String[]::new));
    }

    @Override
    public void configureMessageBroker(MessageBrokerRegistry config) {
        config.enableSimpleBroker("/queue", "/topic/groups/")
                .setTaskScheduler(scheduler).setHeartbeatValue(new long[]{10_000, 10_000});
        config.setUserDestinationPrefix("/user");
    }

    @Override
    public void configureClientInboundChannel(ChannelRegistration registration) {
        registration.interceptors(authentication);
    }

    @Override
    public void configureClientOutboundChannel(ChannelRegistration registration) {
        registration.interceptors(new org.springframework.messaging.support.ChannelInterceptor() {
            @Override
            public org.springframework.messaging.Message<?> preSend(org.springframework.messaging.Message<?> message,
                    org.springframework.messaging.MessageChannel channel) {
                var headers = message.getHeaders();
                if (org.springframework.messaging.simp.SimpMessageHeaderAccessor.getMessageType(headers)
                        != org.springframework.messaging.simp.SimpMessageType.MESSAGE) return message;
                var jwt = sessions.token(org.springframework.messaging.simp.SimpMessageHeaderAccessor.getSessionId(headers));
                var destination = org.springframework.messaging.simp.SimpMessageHeaderAccessor.getDestination(headers);
                if (jwt == null || destination == null) return null;
                boolean allowed = destination.startsWith("/topic/") ? authentication.allowedGroup(jwt, destination) : access.active(jwt);
                return allowed ? message : null;
            }
        });
    }

    @Override
    public void configureWebSocketTransport(WebSocketTransportRegistration registration) {
        registration.setMessageSizeLimit(16 * 1024).setSendBufferSizeLimit(64 * 1024)
                .setSendTimeLimit(10_000).setTimeToFirstMessage(8_000)
                .addDecoratorFactory(delegate -> new WebSocketHandlerDecorator(delegate) {
                    @Override
                    public void afterConnectionEstablished(WebSocketSession session) throws Exception {
                        sessions.opened(session);
                        try {
                            super.afterConnectionEstablished(session);
                        } catch (Exception exception) {
                            sessions.closed(session.getId());
                            throw exception;
                        }
                    }

                    @Override
                    public void afterConnectionClosed(WebSocketSession session, CloseStatus status) throws Exception {
                        try {
                            super.afterConnectionClosed(session, status);
                        } finally {
                            sessions.closed(session.getId());
                        }
                    }
                });
    }
}
