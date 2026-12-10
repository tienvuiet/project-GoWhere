package com.gowhere.shared.realtime;

import java.util.Set;
import org.springframework.context.annotation.Profile;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

@Component
@Profile("!migrate")
public class RealtimePublisher {
    private final SimpMessagingTemplate messaging;

    public RealtimePublisher(SimpMessagingTemplate messaging) {
        this.messaging = messaging;
    }

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void send(RealtimeEvent event) {
        var update = new Update(event.type(), event.id());
        for (String recipient : event.recipients()) {
            messaging.convertAndSendToUser(recipient, "/queue/events", update);
        }
    }

    public record RealtimeEvent(String type, String id, Set<String> recipients) {
        public RealtimeEvent {
            recipients = Set.copyOf(recipients);
        }
    }

    private record Update(String type, String id) {}
}
