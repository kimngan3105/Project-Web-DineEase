package com.dineease.shift;

import com.dineease.audit.AuditService;
import com.dineease.common.ApiException;
import com.dineease.user.RoleName;
import com.dineease.user.User;
import com.dineease.user.UserRepository;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ShiftService {

    public static final ZoneId ZONE = ZoneId.of("Asia/Ho_Chi_Minh");
    public static final Duration MAX_LENGTH = Duration.ofHours(12);
    private static final DateTimeFormatter CLOCK = DateTimeFormatter.ofPattern("HH:mm").withZone(ZONE);

    private final ShiftRepository shifts;
    private final UserRepository users;
    private final AuditService audit;

    public ShiftService(ShiftRepository shifts, UserRepository users, AuditService audit) {
        this.shifts = shifts;
        this.users = users;
        this.audit = audit;
    }

    public record ShiftRequest(@NotNull(message = "Choose a person") Long userId, @NotNull(message = "Choose a start time") Instant startAt,
            @NotNull(message = "Choose an end time") Instant endAt, @Size(max = 255, message = "Keep the note under 255 characters") String note) {
    }

    public record ShiftView(Long id, Long userId, String userName, RoleName userRole, Instant startAt, Instant endAt, String note) {
    }

    @Transactional(readOnly = true)
    public List<ShiftView> list(LocalDate from, LocalDate to, Long userId) {
        LocalDate start = from != null ? from : LocalDate.now(ZONE);
        LocalDate end = to != null ? to : start.plusDays(6);
        if (end.isBefore(start) || end.isAfter(start.plusDays(62))) {
            throw ApiException.badRequest("BAD_RANGE", "Pick a range of at most two months.");
        }
        List<Shift> found = shifts.findInRange(start.atStartOfDay(ZONE).toInstant(), end.plusDays(1).atStartOfDay(ZONE).toInstant(), userId);
        Map<Long, User> people = users.findAllById(found.stream().map(Shift::getUserId).distinct().toList()).stream()
                .collect(Collectors.toMap(User::getId, Function.identity()));
        return found.stream().map(s -> view(s, people.get(s.getUserId()))).toList();
    }

    @Transactional
    public ShiftView create(ShiftRequest body) {
        Shift shift = new Shift();
        apply(shift, body);
        shifts.saveAndFlush(shift);
        audit.record("CREATE_SHIFT", "SHIFT", shift.getId(), Map.of("userId", shift.getUserId()));
        return view(shift, users.findById(shift.getUserId()).orElse(null));
    }

    @Transactional
    public ShiftView update(Long id, ShiftRequest body) {
        Shift shift = shifts.findByIdAndActiveTrue(id).orElseThrow(() -> ApiException.notFound("Shift"));
        apply(shift, body);
        shifts.saveAndFlush(shift);
        audit.record("UPDATE_SHIFT", "SHIFT", id);
        return view(shift, users.findById(shift.getUserId()).orElse(null));
    }

    @Transactional
    public void delete(Long id) {
        Shift shift = shifts.findByIdAndActiveTrue(id).orElseThrow(() -> ApiException.notFound("Shift"));
        shift.setActive(false);
        audit.record("DELETE_SHIFT", "SHIFT", id);
    }

    private void apply(Shift shift, ShiftRequest body) {
        User person = users.findById(body.userId()).orElseThrow(() -> ApiException.invalidField("userId", "This person does not exist"));
        if (!person.isActive() || person.getRole() == RoleName.CUSTOMER) {
            throw ApiException.invalidField("userId", "Only active staff can have shifts");
        }
        if (!body.endAt().isAfter(body.startAt())) {
            throw ApiException.invalidField("endAt", "End time must be after the start time");
        }
        if (Duration.between(body.startAt(), body.endAt()).compareTo(MAX_LENGTH) > 0) {
            throw ApiException.invalidField("endAt", "A shift can be at most 12 hours");
        }
        List<Shift> clashes = shifts.findOverlapping(person.getId(), body.startAt(), body.endAt(), shift.getId() == null ? -1L : shift.getId());
        if (!clashes.isEmpty()) {
            Shift clash = clashes.get(0);
            throw ApiException.conflict("SHIFT_OVERLAP", "This person already has a shift from " + CLOCK.format(clash.getStartAt()) + " to "
                    + CLOCK.format(clash.getEndAt()) + " that day.");
        }
        shift.setUserId(person.getId());
        shift.setStartAt(body.startAt());
        shift.setEndAt(body.endAt());
        shift.setNote(body.note() == null || body.note().isBlank() ? null : body.note().trim());
    }

    private static ShiftView view(Shift s, User person) {
        return new ShiftView(s.getId(), s.getUserId(), person == null ? null : person.getFullName(), person == null ? null : person.getRole(),
                s.getStartAt(), s.getEndAt(), s.getNote());
    }
}
