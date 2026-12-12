package com.dineease.user;

import com.dineease.auth.CurrentUser;
import com.dineease.common.PageResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.time.LocalDate;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/users")
@Tag(name = "Users")
public class UserController {

    private final UserService service;

    public UserController(UserService service) {
        this.service = service;
    }

    @GetMapping("/me")
    @Operation(summary = "Get the signed-in user's profile")
    public UserView me() {
        return UserView.of(service.get(CurrentUser.id()));
    }

    @PutMapping("/me")
    @Operation(summary = "Update the signed-in user's profile")
    public UserView updateMe(@Valid @RequestBody UserRequests.UpdateProfile body) {
        return UserView.of(service.updateProfile(CurrentUser.id(), body));
    }

    @PutMapping("/me/password")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Change the signed-in user's password")
    public void changePassword(@Valid @RequestBody UserRequests.ChangePassword body) {
        service.changePassword(CurrentUser.id(), body);
    }

    @GetMapping
    @PreAuthorize("hasRole('MANAGER')")
    @Operation(summary = "Search users with filters, sorting and paging")
    public PageResponse<UserView> search(@RequestParam(required = false) String q, @RequestParam(required = false) RoleName role,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate createdFrom,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate createdTo,
            @RequestParam(required = false) Boolean hasPhone, @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size, @RequestParam(required = false) String sort) {
        return service.search(new UserService.Filter(q, role, status, createdFrom, createdTo, hasPhone), page, size, sort);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasRole('MANAGER')")
    @Operation(summary = "Create a staff or customer account")
    public UserView create(@Valid @RequestBody UserRequests.CreateUser body) {
        return UserView.of(service.create(body));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('MANAGER')")
    @Operation(summary = "Update a user's name, phone or role")
    public UserView update(@PathVariable Long id, @Valid @RequestBody UserRequests.UpdateUser body) {
        return UserView.of(service.update(id, body));
    }

    @PatchMapping("/{id}/status")
    @PreAuthorize("hasRole('MANAGER')")
    @Operation(summary = "Enable, disable or unlock an account")
    public UserView changeStatus(@PathVariable Long id, @RequestBody UserRequests.ChangeStatus body) {
        return UserView.of(service.changeStatus(id, body));
    }
}
