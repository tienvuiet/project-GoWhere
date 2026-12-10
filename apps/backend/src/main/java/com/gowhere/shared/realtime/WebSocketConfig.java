package com.gowhere.shared.realtime;

import com.gowhere.shared.security.AllowedOrigins;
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

    public WebSocketConfig(AllowedOrigins origins, StompAuthenticationInterceptor authentication,
            StompSessionRegistry sessions, @Qualifier("stompScheduler") TaskScheduler scheduler) {
        this.origins = origins;
        this.authentication = authentication;
        this.sessions = sessions;
        this.scheduler = scheduler;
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
        config.enableSimpleBroker("/queue")
                .setTaskScheduler(scheduler).setHeartbeatValue(new long[]{10_000, 10_000});
        config.setUserDestinationPrefix("/user");
    }

    @Override
    public void configureClientInboundChannel(ChannelRegistration registration) {
        registration.interceptors(authentication);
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
