package com.dineease.security;

import com.dineease.common.ErrorResponse;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.time.Clock;
import java.time.Duration;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;
import tools.jackson.databind.ObjectMapper;

@Component
@Order(Ordered.HIGHEST_PRECEDENCE + 10)
public class RateLimitFilter extends OncePerRequestFilter {

    private static final Logger log = LoggerFactory.getLogger(RateLimitFilter.class);

    private final boolean enabled;
    private final RateLimiter login;
    private final RateLimiter register;
    private final RateLimiter api;
    private final ObjectMapper mapper;

    public RateLimitFilter(@Value("${dineease.rate-limit.enabled:true}") boolean enabled,
            @Value("${dineease.rate-limit.login-per-minute:10}") int loginPerMinute,
            @Value("${dineease.rate-limit.register-per-hour:10}") int registerPerHour,
            @Value("${dineease.rate-limit.api-per-minute:300}") int apiPerMinute, ObjectMapper mapper) {
        this.enabled = enabled;
        Clock clock = Clock.systemUTC();
        this.login = new RateLimiter(loginPerMinute, Duration.ofMinutes(1), clock);
        this.register = new RateLimiter(registerPerHour, Duration.ofHours(1), clock);
        this.api = new RateLimiter(apiPerMinute, Duration.ofMinutes(1), clock);
        this.mapper = mapper;
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        return !enabled || !request.getRequestURI().startsWith("/api/");
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        String ip = request.getRemoteAddr();
        boolean post = "POST".equals(request.getMethod());
        String path = request.getRequestURI();
        RateLimiter.Decision decision = api.check(ip);
        String message = "Too many requests. Please wait a moment and try again.";
        if (decision.allowed() && post && path.equals("/api/v1/auth/login")) {
            decision = login.check(ip);
            message = "Too many sign-in attempts from this network. Please wait a minute and try again.";
        } else if (decision.allowed() && post && path.equals("/api/v1/auth/register")) {
            decision = register.check(ip);
            message = "Too many new accounts from this network. Please try again later.";
        }
        if (decision.allowed()) {
            chain.doFilter(request, response);
            return;
        }
        log.warn("rate limit hit for {} {} from {}", request.getMethod(), path, ip);
        response.setStatus(HttpStatus.TOO_MANY_REQUESTS.value());
        response.setHeader("Retry-After", String.valueOf(decision.retryAfterSeconds()));
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        mapper.writeValue(response.getOutputStream(),
                ErrorResponse.of(HttpStatus.TOO_MANY_REQUESTS.value(), "TOO_MANY_REQUESTS", message, List.of(), path));
    }
}
