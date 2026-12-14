package com.gowhere.integration;

import com.gowhere.websocket.RealtimePublisher;

import java.util.Set;
import java.util.function.Consumer;
import org.junit.jupiter.api.Test;
import org.springframework.context.annotation.AnnotationConfigApplicationContext;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionDefinition;
import org.springframework.transaction.annotation.EnableTransactionManagement;
import org.springframework.transaction.support.AbstractPlatformTransactionManager;
import org.springframework.transaction.support.DefaultTransactionStatus;
import org.springframework.transaction.support.TransactionTemplate;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;

class RealtimePublisherTest {
    @Test
    void publishesOnlyAfterCommit() {
        withPublisher(context -> {
            var messaging = context.getBean(SimpMessagingTemplate.class);
            var transaction = new TransactionTemplate(context.getBean(PlatformTransactionManager.class));
            var event = new RealtimePublisher.RealtimeEvent("vote.changed", "vote-1", Set.of("user-1"));
            context.publishEvent(event);
            transaction.executeWithoutResult(status -> {
                context.publishEvent(event);
                status.setRollbackOnly();
            });
            verifyNoInteractions(messaging);

            transaction.executeWithoutResult(status -> {
                context.publishEvent(event);
                verifyNoInteractions(messaging);
            });
            verify(messaging).convertAndSendToUser(eq("user-1"), eq("/queue/events"), any());
        });
    }

    private static void withPublisher(Consumer<AnnotationConfigApplicationContext> test) {
        try (var context = new AnnotationConfigApplicationContext()) {
            context.register(Config.class, RealtimePublisher.class);
            context.registerBean(SimpMessagingTemplate.class, () -> mock(SimpMessagingTemplate.class));
            context.registerBean(PlatformTransactionManager.class, TestTransactionManager::new);
            context.refresh();
            test.accept(context);
        }
    }

    @EnableTransactionManagement
    static class Config {}

    static class TestTransactionManager extends AbstractPlatformTransactionManager {
        @Override protected Object doGetTransaction() { return new Object(); }
        @Override protected void doBegin(Object transaction, TransactionDefinition definition) {}
        @Override protected void doCommit(DefaultTransactionStatus status) {}
        @Override protected void doRollback(DefaultTransactionStatus status) {}
    }
}
