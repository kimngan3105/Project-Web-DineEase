package com.dineease.security;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockFilterChain;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.json.JsonMapper;

class RateLimitTest {

    private static class MovableClock extends Clock {
        private Instant now = Instant.parse("2026-12-11T05:00:00Z");

        void advance(Duration d) {
            now = now.plus(d);
        }

        @Override
        public ZoneOffset getZone() {
            return ZoneOffset.UTC;
        }

        @Override
        public Clock withZone(java.time.ZoneId zone) {
            return this;
        }

        @Override
        public Instant instant() {
            return now;
        }
    }

    @Test
    void limiterBlocksAfterTheLimitAndResetsWithTheWindow() {
        MovableClock clock = new MovableClock();
        RateLimiter limiter = new RateLimiter(3, Duration.ofMinutes(1), clock);
        assertThat(limiter.check("1.1.1.1").allowed()).isTrue();
        assertThat(limiter.check("1.1.1.1").allowed()).isTrue();
        assertThat(limiter.check("1.1.1.1").remaining()).isZero();
        RateLimiter.Decision blocked = limiter.check("1.1.1.1");
        assertThat(blocked.allowed()).isFalse();
        assertThat(blocked.retryAfterSeconds()).isEqualTo(60);
        assertThat(limiter.check("2.2.2.2").allowed()).isTrue();
        clock.advance(Duration.ofSeconds(61));
        assertThat(limiter.check("1.1.1.1").allowed()).isTrue();
    }

    @Test
    void filterAnswers429ForTooManySignInsButLeavesOtherPathsAlone() throws Exception {
        ObjectMapper mapper = JsonMapper.builder().findAndAddModules().build();
        RateLimitFilter filter = new RateLimitFilter(true, 2, 10, 100, mapper);
        for (int i = 0; i < 2; i++) {
            MockHttpServletResponse ok = run(filter, "POST", "/api/v1/auth/login");
            assertThat(ok.getStatus()).isEqualTo(200);
        }
        MockHttpServletResponse blocked = run(filter, "POST", "/api/v1/auth/login");
        assertThat(blocked.getStatus()).isEqualTo(429);
        assertThat(blocked.getHeader("Retry-After")).isNotBlank();
        assertThat(blocked.getContentAsString()).contains("TOO_MANY_REQUESTS");
        assertThat(run(filter, "GET", "/api/v1/menu-items").getStatus()).isEqualTo(200);
        assertThat(run(filter, "GET", "/index.html").getStatus()).isEqualTo(200);
    }

    private static MockHttpServletResponse run(RateLimitFilter filter, String method, String path) throws Exception {
        MockHttpServletRequest request = new MockHttpServletRequest(method, path);
        request.setRemoteAddr("10.0.0.7");
        MockHttpServletResponse response = new MockHttpServletResponse();
        filter.doFilter(request, response, new MockFilterChain());
        return response;
    }
}
