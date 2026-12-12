package com.dineease.security;

import java.time.Clock;
import java.time.Duration;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

public class RateLimiter {

    private static final int CLEANUP_THRESHOLD = 10_000;

    private final int limit;
    private final long windowMillis;
    private final Clock clock;
    private final Map<String, Window> windows = new ConcurrentHashMap<>();

    public RateLimiter(int limit, Duration window, Clock clock) {
        this.limit = limit;
        this.windowMillis = window.toMillis();
        this.clock = clock;
    }

    public record Decision(boolean allowed, int remaining, long retryAfterSeconds) {
    }

    private record Window(long start, int count) {
    }

    public Decision check(String key) {
        long now = clock.millis();
        if (windows.size() > CLEANUP_THRESHOLD) {
            windows.entrySet().removeIf(e -> now - e.getValue().start() >= windowMillis);
        }
        Window window = windows.compute(key, (k, current) -> current == null || now - current.start() >= windowMillis
                ? new Window(now, 1) : new Window(current.start(), current.count() + 1));
        if (window.count() <= limit) {
            return new Decision(true, limit - window.count(), 0);
        }
        long retry = Math.max(1, (window.start() + windowMillis - now + 999) / 1000);
        return new Decision(false, 0, retry);
    }

    public int limit() {
        return limit;
    }
}
