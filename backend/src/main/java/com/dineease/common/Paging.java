package com.dineease.common;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;

public final class Paging {

    public static final int MAX_SIZE = 100;
    public static final int MAX_SORT_KEYS = 3;

    private Paging() {
    }

    public record SortKey(String key, boolean descending) {
    }

    public static List<SortKey> parse(String sort, Set<String> allowed, String defaultSort) {
        List<SortKey> keys = read(sort, allowed);
        return keys.isEmpty() ? read(defaultSort, allowed) : keys;
    }

    public static Pageable of(int page, int size, String sort, Map<String, String> allowedSorts, String defaultSort) {
        int safePage = Math.max(0, page);
        int safeSize = Math.min(MAX_SIZE, Math.max(1, size));
        List<Sort.Order> orders = new ArrayList<>();
        for (SortKey key : parse(sort, allowedSorts.keySet(), defaultSort)) {
            String property = allowedSorts.get(key.key());
            orders.add(key.descending() ? Sort.Order.desc(property) : Sort.Order.asc(property));
        }
        orders.add(Sort.Order.asc("id"));
        return PageRequest.of(safePage, safeSize, Sort.by(orders));
    }

    public static <T> Comparator<T> comparator(String sort, Map<String, Comparator<T>> allowed, String defaultSort) {
        Comparator<T> result = null;
        for (SortKey key : parse(sort, allowed.keySet(), defaultSort)) {
            Comparator<T> next = key.descending() ? allowed.get(key.key()).reversed() : allowed.get(key.key());
            result = result == null ? next : result.thenComparing(next);
        }
        return result == null ? (a, b) -> 0 : result;
    }

    private static List<SortKey> read(String sort, Set<String> allowed) {
        List<SortKey> keys = new ArrayList<>();
        if (sort == null || sort.isBlank()) return keys;
        String[] tokens = sort.split("[,;]");
        Set<String> seen = new LinkedHashSet<>();
        for (int i = 0; i < tokens.length && keys.size() < MAX_SORT_KEYS; i++) {
            String token = tokens[i].trim();
            if (token.isEmpty() || isDirection(token)) continue;
            boolean descending = i + 1 < tokens.length && "desc".equalsIgnoreCase(tokens[i + 1].trim());
            if (allowed.contains(token) && seen.add(token)) {
                keys.add(new SortKey(token, descending));
            }
        }
        return keys;
    }

    private static boolean isDirection(String token) {
        return "asc".equalsIgnoreCase(token) || "desc".equalsIgnoreCase(token);
    }
}
