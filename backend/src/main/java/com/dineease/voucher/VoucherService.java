package com.dineease.voucher;

import com.dineease.audit.AuditService;
import com.dineease.common.ApiException;
import com.dineease.common.PageResponse;
import com.dineease.common.Paging;
import com.dineease.common.SearchText;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.time.format.DateTimeParseException;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class VoucherService {

    public static final ZoneId ZONE = ZoneId.of("Asia/Ho_Chi_Minh");

    private static final Map<String, Comparator<VoucherView>> SORTS = Map.of(
            "code", Comparator.comparing(VoucherView::code),
            "title", Comparator.comparing(VoucherView::title, String.CASE_INSENSITIVE_ORDER),
            "validFrom", Comparator.comparing(VoucherView::validFrom),
            "validTo", Comparator.comparing(VoucherView::validTo),
            "used", Comparator.comparingLong(VoucherView::used));

    private final VoucherRepository vouchers;
    private final AuditService audit;

    public VoucherService(VoucherRepository vouchers, AuditService audit) {
        this.vouchers = vouchers;
        this.audit = audit;
    }

    public record VoucherRequest(
            @NotBlank(message = "Enter a code") @Pattern(regexp = "^[A-Za-z0-9]{4,30}$", message = "4 to 30 letters or digits") String code,
            @NotBlank(message = "Enter a title") @Size(max = 150, message = "Keep the title under 150 characters") String title,
            @Size(max = 1000, message = "Keep the description under 1000 characters") String description,
            @NotNull(message = "Choose a type") DiscountType type,
            @NotNull(message = "Enter a value above 0") @DecimalMin(value = "0.01", message = "Enter a value above 0")
            @DecimalMax(value = "100000000", message = "That value is too large") BigDecimal value,
            @DecimalMin(value = "0.01", message = "Leave empty or enter an amount above 0") BigDecimal maxDiscount,
            @DecimalMin(value = "0", message = "Cannot be negative") BigDecimal minSubtotal,
            OrderType orderType,
            Boolean firstOrderOnly,
            @Min(value = 1, message = "Leave empty or use 1 or more") @Max(value = 1000000, message = "Use a smaller number") Integer usageLimit,
            @Min(value = 1, message = "Leave empty or use 1 or more") @Max(value = 1000, message = "Use a smaller number") Integer perUserLimit,
            @NotBlank(message = "Choose a start date") String validFrom,
            @NotBlank(message = "Choose an end date") String validTo,
            Boolean active,
            Boolean featured) {
    }

    public record VoucherView(Long id, String code, String title, String description, DiscountType type, BigDecimal value,
            BigDecimal maxDiscount, BigDecimal minSubtotal, OrderType orderType, boolean firstOrderOnly, Integer usageLimit,
            Integer perUserLimit, Instant validFrom, Instant validTo, boolean featured, boolean active, String imageUrl,
            VoucherStatus status, long used) {
    }

    @Transactional(readOnly = true)
    public List<VoucherView> publicList() {
        Instant now = Instant.now();
        return vouchers.findByActiveTrue().stream()
                .filter(v -> {
                    VoucherStatus status = v.statusAt(now);
                    return status == VoucherStatus.ACTIVE || status == VoucherStatus.UPCOMING;
                })
                .sorted(Comparator.comparing(Voucher::isFeatured).reversed().thenComparing(Voucher::getValidTo))
                .map(v -> view(v, now, 0))
                .toList();
    }

    @Transactional(readOnly = true)
    public PageResponse<VoucherView> manage(String q, VoucherStatus status, int page, int size, String sort) {
        Instant now = Instant.now();
        Map<Long, Long> uses = uses();
        String pattern = q == null || q.isBlank() ? null : SearchText.normalize(q);
        List<VoucherView> sorted = vouchers.findAll().stream()
                .filter(v -> pattern == null || SearchText.normalize(v.getCode() + " " + v.getTitle()).contains(pattern))
                .map(v -> view(v, now, uses.getOrDefault(v.getId(), 0L)))
                .filter(v -> status == null || v.status() == status)
                .sorted(Paging.comparator(sort, SORTS, "validTo,desc"))
                .toList();
        return PageResponse.slice(sorted, page, size);
    }

    @Transactional
    public VoucherView create(VoucherRequest body) {
        Voucher voucher = new Voucher();
        apply(voucher, body);
        vouchers.saveAndFlush(voucher);
        audit.record("CREATE_VOUCHER", "VOUCHER", voucher.getId());
        return view(voucher, Instant.now(), 0);
    }

    @Transactional
    public VoucherView update(Long id, VoucherRequest body) {
        Voucher voucher = vouchers.findById(id).orElseThrow(() -> ApiException.notFound("Voucher"));
        apply(voucher, body);
        vouchers.saveAndFlush(voucher);
        audit.record("UPDATE_VOUCHER", "VOUCHER", id);
        return view(voucher, Instant.now(), uses().getOrDefault(id, 0L));
    }

    private void apply(Voucher voucher, VoucherRequest body) {
        String code = body.code().trim().toUpperCase();
        vouchers.findByCode(code).filter(other -> !other.getId().equals(voucher.getId())).ifPresent(other -> {
            throw ApiException.duplicate("code", "This code already exists");
        });
        if (body.type() == DiscountType.PERCENT && body.value().compareTo(BigDecimal.valueOf(100)) > 0) {
            throw ApiException.invalidField("value", "At most 100%");
        }
        Instant from = parseTime("validFrom", body.validFrom());
        Instant to = parseTime("validTo", body.validTo());
        if (!to.isAfter(from)) {
            throw ApiException.invalidField("validTo", "End date must be after the start date");
        }
        voucher.setCode(code);
        voucher.setTitle(body.title().trim());
        voucher.setDescription(body.description() == null || body.description().isBlank() ? null : body.description().trim());
        voucher.setType(body.type());
        voucher.setValue(body.value());
        voucher.setMaxDiscount(body.type() == DiscountType.PERCENT ? body.maxDiscount() : null);
        voucher.setMinSubtotal(body.minSubtotal() == null ? BigDecimal.ZERO : body.minSubtotal());
        voucher.setOrderType(body.orderType());
        voucher.setFirstOrderOnly(Boolean.TRUE.equals(body.firstOrderOnly()));
        voucher.setUsageLimit(body.usageLimit());
        voucher.setPerUserLimit(body.perUserLimit() == null ? voucher.getPerUserLimit() : body.perUserLimit());
        voucher.setValidFrom(from);
        voucher.setValidTo(to);
        voucher.setActive(body.active() == null || body.active());
        voucher.setFeatured(Boolean.TRUE.equals(body.featured()));
    }

    static Instant parseTime(String field, String value) {
        String text = value.trim();
        try {
            return OffsetDateTime.parse(text).toInstant();
        } catch (DateTimeParseException ignored) {
            try {
                return LocalDateTime.parse(text).atZone(ZONE).toInstant();
            } catch (DateTimeParseException ex) {
                throw ApiException.invalidField(field, "Use a date like 2026-12-31");
            }
        }
    }

    private Map<Long, Long> uses() {
        Map<Long, Long> uses = new HashMap<>();
        for (Object[] row : vouchers.countUses()) {
            uses.put(((Number) row[0]).longValue(), ((Number) row[1]).longValue());
        }
        return uses;
    }

    static VoucherView view(Voucher v, Instant now, long used) {
        return new VoucherView(v.getId(), v.getCode(), v.getTitle(), v.getDescription() == null ? "" : v.getDescription(), v.getType(),
                v.getValue(), v.getMaxDiscount(), v.getMinSubtotal(), v.getOrderType(), v.isFirstOrderOnly(), v.getUsageLimit(),
                v.getPerUserLimit(), v.getValidFrom(), v.getValidTo(), v.isFeatured(), v.isActive(), v.getImageUrl(), v.statusAt(now), used);
    }
}
