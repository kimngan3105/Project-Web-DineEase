package com.dineease.auth;

import com.dineease.audit.AuditService;
import com.dineease.common.ApiException;
import com.dineease.user.User;
import com.dineease.user.UserRepository;
import com.dineease.user.UserRequests;
import com.dineease.user.UserService;
import com.dineease.user.UserView;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import java.time.Instant;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.DisabledException;
import org.springframework.security.authentication.LockedException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.authentication.logout.SecurityContextLogoutHandler;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/auth")
@Tag(name = "Authentication")
public class AuthController {

    private static final Logger log = LoggerFactory.getLogger(AuthController.class);

    private final AuthenticationManager authenticationManager;
    private final SecurityContextRepository contextRepository;
    private final UserRepository users;
    private final UserService userService;
    private final AuditService audit;
    private final long lockMinutes;

    public AuthController(AuthenticationManager authenticationManager, SecurityContextRepository contextRepository, UserRepository users,
            UserService userService, AuditService audit, @Value("${dineease.security.lock-minutes:15}") long lockMinutes) {
        this.authenticationManager = authenticationManager;
        this.contextRepository = contextRepository;
        this.users = users;
        this.userService = userService;
        this.audit = audit;
        this.lockMinutes = lockMinutes;
    }

    @GetMapping("/me")
    @Transactional(readOnly = true)
    @Operation(summary = "Return the signed-in user, or 401 when signed out")
    public ResponseEntity<UserView> me() {
        return CurrentUser.find()
                .flatMap(u -> users.findById(u.getId()))
                .filter(User::isActive)
                .map(u -> ResponseEntity.ok(UserView.of(u)))
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "UNAUTHORIZED", "Not signed in."));
    }

    @PostMapping("/login")
    @Transactional(noRollbackFor = ApiException.class)
    @Operation(summary = "Sign in with email and password; locks the account for 15 minutes after 5 failed attempts")
    public UserView login(@Valid @RequestBody UserRequests.Login body, HttpServletRequest request, HttpServletResponse response) {
        String email = body.email().trim();
        User user = users.findByEmailIgnoreCase(email).orElse(null);
        Instant now = Instant.now();
        if (user != null && user.isLocked()) {
            log.warn("login blocked for locked account {}", user.getId());
            throw new ApiException(HttpStatus.LOCKED, "ACCOUNT_LOCKED",
                    "This account is locked after " + User.MAX_FAILED_LOGINS + " failed attempts. Try again in " + lockMinutes + " minutes.");
        }
        Authentication authentication;
        try {
            authentication = authenticationManager.authenticate(UsernamePasswordAuthenticationToken.unauthenticated(email, body.password()));
        } catch (DisabledException ex) {
            throw new ApiException(HttpStatus.FORBIDDEN, "ACCOUNT_DISABLED", "This account has been disabled. Please contact the restaurant.");
        } catch (LockedException ex) {
            throw new ApiException(HttpStatus.LOCKED, "ACCOUNT_LOCKED", "This account is locked. Try again later.");
        } catch (BadCredentialsException ex) {
            if (user != null) {
                user.registerFailedLogin(now, lockMinutes);
                audit.record(user.getId(), "LOGIN_FAILED", "USER", user.getId(), Map.of("attempt", user.getFailedLoginCount()));
                log.warn("failed login for user {} ({} attempts)", user.getId(), user.getFailedLoginCount());
            } else {
                log.warn("failed login for unknown email");
            }
            throw new ApiException(HttpStatus.UNAUTHORIZED, "BAD_CREDENTIALS", "Email or password is incorrect.");
        }

        if (request.getSession(false) != null) {
            request.changeSessionId();
        }
        SecurityContext context = SecurityContextHolder.createEmptyContext();
        context.setAuthentication(authentication);
        SecurityContextHolder.setContext(context);
        contextRepository.saveContext(context, request, response);

        user.registerSuccessfulLogin(now);
        audit.record(user.getId(), "LOGIN", "USER", user.getId(), null);
        log.info("user {} signed in", user.getId());
        return UserView.of(user);
    }

    @PostMapping("/logout")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Sign out and end the session")
    public void logout(HttpServletRequest request, HttpServletResponse response) {
        CurrentUser.find().ifPresent(u -> audit.record(u.getId(), "LOGOUT", "USER", u.getId(), null));
        new SecurityContextLogoutHandler().logout(request, response, SecurityContextHolder.getContext().getAuthentication());
    }

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Create a customer account")
    public UserView register(@Valid @RequestBody UserRequests.Register body) {
        return UserView.of(userService.register(body));
    }
}
