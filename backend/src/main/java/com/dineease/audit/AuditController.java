package com.dineease.audit;

import com.dineease.common.PageResponse;
import com.dineease.common.Paging;
import com.dineease.common.SearchText;
import com.dineease.user.User;
import com.dineease.user.UserRepository;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.persistence.criteria.Predicate;
import jakarta.persistence.criteria.Root;
import jakarta.persistence.criteria.Subquery;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.data.domain.Page;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/audit-logs")
@Tag(name = "Activity log")
public class AuditController {

    public static final ZoneId ZONE = ZoneId.of("Asia/Ho_Chi_Minh");
    private static final Map<String, String> SORTS = Map.of("createdAt", "createdAt", "action", "action");

    private final AuditLogRepository logs;
    private final UserRepository users;

    public AuditController(AuditLogRepository logs, UserRepository users) {
        this.logs = logs;
        this.users = users;
    }

    public record AuditView(Long id, Long userId, String userName, String action, String entityType, Long entityId,
            Map<String, Object> details, String ipAddress, Instant createdAt) {
    }

    @GetMapping
    @PreAuthorize("hasRole('MANAGER')")
    @Transactional(readOnly = true)
    @Operation(summary = "Search the activity log")
    public PageResponse<AuditView> search(@RequestParam(required = false) String q, @RequestParam(required = false) String action,
            @RequestParam(required = false) String entityType,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
            @RequestParam(defaultValue = "0") int page, @RequestParam(defaultValue = "20") int size,
            @RequestParam(required = false) String sort) {
        Specification<AuditLog> spec = (root, query, cb) -> {
            List<Predicate> where = new ArrayList<>();
            if (action != null && !action.isBlank()) where.add(cb.equal(root.get("action"), action));
            if (entityType != null && !entityType.isBlank()) where.add(cb.equal(root.get("entityType"), entityType));
            if (from != null) where.add(cb.greaterThanOrEqualTo(root.get("createdAt"), from.atStartOfDay(ZONE).toInstant()));
            if (to != null) where.add(cb.lessThan(root.get("createdAt"), to.plusDays(1).atStartOfDay(ZONE).toInstant()));
            if (q != null && !q.isBlank()) {
                Subquery<Long> byName = query.subquery(Long.class);
                Root<User> user = byName.from(User.class);
                byName.select(user.get("id")).where(cb.like(SearchText.of(cb, user.get("fullName")), SearchText.pattern(q)));
                where.add(root.get("userId").in(byName));
            }
            return cb.and(where.toArray(Predicate[]::new));
        };
        Page<AuditLog> result = logs.findAll(spec, Paging.of(page, size, sort, SORTS, "createdAt,desc"));
        Map<Long, String> names = users.findAllById(result.getContent().stream().map(AuditLog::getUserId).filter(id -> id != null).toList())
                .stream().collect(Collectors.toMap(User::getId, User::getFullName));
        Function<AuditLog, AuditView> view = l -> new AuditView(l.getId(), l.getUserId(),
                l.getUserId() == null ? "System" : names.getOrDefault(l.getUserId(), "Unknown"), l.getAction(), l.getEntityType(),
                l.getEntityId(), l.getDetails(), l.getIpAddress(), l.getCreatedAt());
        return PageResponse.of(result, view);
    }
}
