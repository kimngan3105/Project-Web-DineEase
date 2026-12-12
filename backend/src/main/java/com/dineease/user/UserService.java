package com.dineease.user;

import com.dineease.audit.AuditService;
import com.dineease.auth.CurrentUser;
import com.dineease.common.ApiException;
import com.dineease.common.PageResponse;
import com.dineease.common.Paging;
import com.dineease.common.SearchText;
import jakarta.persistence.criteria.Predicate;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class UserService {

    private static final ZoneId ZONE = ZoneId.of("Asia/Ho_Chi_Minh");
    private static final Map<String, String> SORTS = Map.of("fullName", "fullName", "email", "email", "createdAt", "createdAt",
            "role", "primaryRoleId");

    private final UserRepository users;
    private final RoleRepository roles;
    private final PasswordEncoder encoder;
    private final AuditService audit;

    public UserService(UserRepository users, RoleRepository roles, PasswordEncoder encoder, AuditService audit) {
        this.users = users;
        this.roles = roles;
        this.encoder = encoder;
        this.audit = audit;
    }

    public record Filter(String q, RoleName role, String status, LocalDate createdFrom, LocalDate createdTo, Boolean hasPhone) {
    }

    @Transactional
    public User register(UserRequests.Register body) {
        User user = newUser(body.fullName(), body.email(), body.phone(), body.address(), body.password(), RoleName.CUSTOMER);
        audit.record(user.getId(), "REGISTER", "USER", user.getId(), null);
        return user;
    }

    @Transactional
    public User create(UserRequests.CreateUser body) {
        User user = newUser(body.fullName(), body.email(), blankToNull(body.phone()), null, body.password(), body.role());
        audit.record("CREATE_USER", "USER", user.getId(), Map.of("role", body.role().name()));
        return user;
    }

    @Transactional(readOnly = true)
    public User get(Long id) {
        return users.findById(id).orElseThrow(() -> ApiException.notFound("User"));
    }

    @Transactional
    public User updateProfile(Long id, UserRequests.UpdateProfile body) {
        User user = get(id);
        user.setFullName(body.fullName().trim());
        user.setPhone(body.phone().trim());
        user.setAddress(blankToNull(body.address()));
        audit.record("UPDATE_PROFILE", "USER", id);
        return user;
    }

    @Transactional
    public void changePassword(Long id, UserRequests.ChangePassword body) {
        User user = get(id);
        if (!encoder.matches(body.currentPassword(), user.getPasswordHash())) {
            throw ApiException.invalidField("currentPassword", "Current password is incorrect");
        }
        if (encoder.matches(body.newPassword(), user.getPasswordHash())) {
            throw ApiException.invalidField("newPassword", "Choose a password you have not used just now");
        }
        user.setPasswordHash(encoder.encode(body.newPassword()));
        audit.record("CHANGE_PASSWORD", "USER", id);
    }

    @Transactional
    public User update(Long id, UserRequests.UpdateUser body) {
        User user = get(id);
        if (body.fullName() != null && !body.fullName().isBlank()) user.setFullName(body.fullName().trim());
        if (body.phone() != null) user.setPhone(blankToNull(body.phone()));
        if (body.role() != null && body.role() != user.getRole()) {
            if (id.equals(CurrentUser.id())) {
                throw ApiException.conflict("SELF_ROLE", "You cannot change your own role.");
            }
            setRole(user, body.role());
        }
        audit.record("UPDATE_USER", "USER", id, Map.of("role", user.getRole().name()));
        return user;
    }

    @Transactional
    public User changeStatus(Long id, UserRequests.ChangeStatus body) {
        User user = get(id);
        if (id.equals(CurrentUser.id())) {
            throw ApiException.conflict("SELF_DISABLE", "You cannot change the status of your own account.");
        }
        if (Boolean.TRUE.equals(body.unlock())) {
            user.unlock();
            audit.record("UNLOCK_USER", "USER", id);
        }
        if (body.active() != null && body.active() != user.isActive()) {
            user.setActive(body.active());
            audit.record(body.active() ? "ENABLE_USER" : "DISABLE_USER", "USER", id);
        }
        return user;
    }

    @Transactional(readOnly = true)
    public PageResponse<UserView> search(Filter f, int page, int size, String sort) {
        Specification<User> spec = (root, query, cb) -> {
            List<Predicate> where = new ArrayList<>();
            if (f.q() != null && !f.q().isBlank()) {
                String pattern = SearchText.pattern(f.q());
                where.add(cb.or(cb.like(SearchText.of(cb, root.get("fullName")), pattern),
                        cb.like(cb.lower(root.get("email")), "%" + f.q().trim().toLowerCase() + "%"),
                        cb.like(root.get("phone"), "%" + f.q().trim() + "%")));
            }
            if (f.role() != null) where.add(cb.equal(root.get("primaryRoleId"), f.role().id()));
            if ("ACTIVE".equals(f.status())) {
                where.add(cb.isTrue(root.get("active")));
                where.add(cb.or(cb.isNull(root.get("lockedUntil")), cb.lessThan(root.get("lockedUntil"), java.time.Instant.now())));
            } else if ("LOCKED".equals(f.status())) {
                where.add(cb.greaterThan(root.get("lockedUntil"), java.time.Instant.now()));
            } else if ("DISABLED".equals(f.status())) {
                where.add(cb.isFalse(root.get("active")));
            }
            if (f.createdFrom() != null) where.add(cb.greaterThanOrEqualTo(root.get("createdAt"), f.createdFrom().atStartOfDay(ZONE).toInstant()));
            if (f.createdTo() != null) where.add(cb.lessThan(root.get("createdAt"), f.createdTo().plusDays(1).atStartOfDay(ZONE).toInstant()));
            if (Boolean.TRUE.equals(f.hasPhone())) where.add(cb.isNotNull(root.get("phone")));
            if (Boolean.FALSE.equals(f.hasPhone())) where.add(cb.isNull(root.get("phone")));
            return cb.and(where.toArray(Predicate[]::new));
        };
        return PageResponse.of(users.findAll(spec, Paging.of(page, size, sort, SORTS, "createdAt,desc")), UserView::of);
    }

    private User newUser(String fullName, String email, String phone, String address, String password, RoleName role) {
        String cleanEmail = email.trim();
        if (users.existsByEmailIgnoreCase(cleanEmail)) {
            throw ApiException.duplicate("email", "This email is already registered");
        }
        User user = new User();
        user.setFullName(fullName.trim());
        user.setEmail(cleanEmail);
        user.setPhone(phone == null ? null : phone.trim());
        user.setAddress(blankToNull(address));
        user.setPasswordHash(encoder.encode(password));
        setRole(user, role);
        return users.saveAndFlush(user);
    }

    private void setRole(User user, RoleName role) {
        Role entity = roles.findByName(role).orElseThrow(() -> new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "ROLE_MISSING",
                "Role " + role + " is missing from the database."));
        user.getRoles().clear();
        user.getRoles().add(entity);
    }

    private static String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
