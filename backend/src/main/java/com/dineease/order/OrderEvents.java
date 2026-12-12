package com.dineease.order;

import com.dineease.auth.AuthUser;
import com.dineease.user.RoleName;
import java.io.IOException;
import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.MediaType;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

@Component
public class OrderEvents {

    private static final Logger log = LoggerFactory.getLogger(OrderEvents.class);
    private static final long TIMEOUT_MS = 30 * 60 * 1000L;
    private static final int MAX_LISTENERS = 200;

    private final Map<SseEmitter, Listener> listeners = new ConcurrentHashMap<>();

    public record OrderChanged(Long id, String orderCode, OrderStatus status, String change, Instant at) {
    }

    private record Listener(Long userId, boolean staff) {
    }

    public SseEmitter subscribe(AuthUser user) {
        if (listeners.size() >= MAX_LISTENERS) {
            listeners.keySet().stream().findFirst().ifPresent(SseEmitter::complete);
        }
        SseEmitter emitter = new SseEmitter(TIMEOUT_MS);
        listeners.put(emitter, new Listener(user.getId(), user.getRole() != RoleName.CUSTOMER));
        emitter.onCompletion(() -> listeners.remove(emitter));
        emitter.onTimeout(() -> listeners.remove(emitter));
        emitter.onError(error -> listeners.remove(emitter));
        try {
            emitter.send(SseEmitter.event().name("ready").data(Map.of("at", Instant.now().toString())).reconnectTime(3000));
        } catch (IOException ex) {
            listeners.remove(emitter);
        }
        return emitter;
    }

    public void publish(Order order, String change) {
        OrderChanged event = new OrderChanged(order.getId(), order.getOrderCode(), order.getStatus(), change, Instant.now());
        Long ownerId = order.getCustomerId();
        Runnable send = () -> broadcast(event, ownerId);
        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    send.run();
                }
            });
        } else {
            send.run();
        }
    }

    public int listenerCount() {
        return listeners.size();
    }

    @Scheduled(fixedRate = 25000, initialDelay = 25000)
    public void heartbeat() {
        listeners.keySet().forEach(emitter -> {
            try {
                emitter.send(SseEmitter.event().comment("keep-alive"));
            } catch (IOException | IllegalStateException ex) {
                listeners.remove(emitter);
            }
        });
    }

    private void broadcast(OrderChanged event, Long ownerId) {
        listeners.forEach((emitter, listener) -> {
            if (!listener.staff() && !listener.userId().equals(ownerId)) return;
            try {
                emitter.send(SseEmitter.event().name("order").data(event, MediaType.APPLICATION_JSON));
            } catch (IOException | IllegalStateException ex) {
                listeners.remove(emitter);
            }
        });
        log.debug("order {} {} sent to {} listeners", event.orderCode(), event.change(), listeners.size());
    }
}
