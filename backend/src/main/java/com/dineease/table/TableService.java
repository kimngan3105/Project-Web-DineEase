package com.dineease.table;

import com.dineease.audit.AuditService;
import com.dineease.common.ApiException;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Pattern;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class TableService {

    private static final Comparator<String> NATURAL = Comparator.comparing((String code) -> code.replaceAll("\\d", ""))
            .thenComparingInt(code -> {
                String digits = code.replaceAll("\\D", "");
                return digits.isEmpty() ? 0 : Integer.parseInt(digits);
            });

    private final DiningTableRepository tables;
    private final JdbcTemplate jdbc;
    private final AuditService audit;

    public TableService(DiningTableRepository tables, JdbcTemplate jdbc, AuditService audit) {
        this.tables = tables;
        this.jdbc = jdbc;
        this.audit = audit;
    }

    public record TableRequest(
            @Pattern(regexp = "^[A-Za-z0-9-]{1,10}$", message = "Use up to 10 letters, digits or dashes") String code,
            @Min(value = 1, message = "At least 1 seat") @Max(value = 20, message = "At most 20 seats") Integer capacity,
            TableStatus status) {
    }

    public record TableView(Long id, String code, int capacity, TableStatus status, boolean active) {
    }

    @Transactional(readOnly = true)
    public List<TableView> list() {
        return tables.findByActiveTrue().stream().sorted(Comparator.comparing(DiningTable::getCode, NATURAL)).map(TableService::view).toList();
    }

    @Transactional
    public TableView create(TableRequest body) {
        if (body.code() == null || body.code().isBlank()) throw ApiException.invalidField("code", "Enter a table code");
        if (body.capacity() == null) throw ApiException.invalidField("capacity", "Enter the number of seats");
        String code = body.code().trim().toUpperCase();
        DiningTable table = tables.findByCodeIgnoreCase(code).orElse(null);
        if (table != null && table.isActive()) {
            throw ApiException.duplicate("code", "A table with this code already exists");
        }
        if (table == null) {
            table = new DiningTable();
            table.setCode(code);
        }
        table.setActive(true);
        table.setStatus(TableStatus.AVAILABLE);
        table.setCapacity(body.capacity());
        tables.saveAndFlush(table);
        audit.record("CREATE_TABLE", "TABLE", table.getId());
        return view(table);
    }

    @Transactional
    public TableView update(Long id, TableRequest body, boolean manager) {
        DiningTable table = tables.findById(id).filter(DiningTable::isActive).orElseThrow(() -> ApiException.notFound("Table"));
        if (manager && body.code() != null && !body.code().isBlank()) {
            String code = body.code().trim().toUpperCase();
            tables.findByCodeIgnoreCase(code).filter(other -> !other.getId().equals(id)).ifPresent(other -> {
                throw ApiException.duplicate("code", "A table with this code already exists");
            });
            table.setCode(code);
        }
        if (manager && body.capacity() != null) table.setCapacity(body.capacity());
        if (body.status() != null && body.status() != table.getStatus()) {
            if (body.status() == TableStatus.AVAILABLE && hasOpenOrder(id)) {
                throw ApiException.conflict("TABLE_IN_USE", "This table still has an open order.");
            }
            table.setStatus(body.status());
        }
        audit.record("UPDATE_TABLE", "TABLE", id, Map.of("status", table.getStatus().name()));
        return view(table);
    }

    @Transactional
    public void delete(Long id) {
        DiningTable table = tables.findById(id).filter(DiningTable::isActive).orElseThrow(() -> ApiException.notFound("Table"));
        if (table.getStatus() == TableStatus.OCCUPIED || hasOpenOrder(id)) {
            throw ApiException.conflict("TABLE_IN_USE", "This table has an open order.");
        }
        table.setActive(false);
        audit.record("DELETE_TABLE", "TABLE", id);
    }

    public boolean hasOpenOrder(Long tableId) {
        Integer open = jdbc.queryForObject("select count(*) from orders where table_id = ? and status not in ('PAID', 'CANCELLED')", Integer.class,
                tableId);
        return open != null && open > 0;
    }

    static TableView view(DiningTable t) {
        return new TableView(t.getId(), t.getCode(), t.getCapacity(), t.getStatus(), t.isActive());
    }
}
