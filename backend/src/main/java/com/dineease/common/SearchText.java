package com.dineease.common;

import jakarta.persistence.criteria.CriteriaBuilder;
import jakarta.persistence.criteria.Expression;
import java.text.Normalizer;
import java.util.Locale;

public final class SearchText {

    private SearchText() {
    }

    public static String normalize(String value) {
        String noMarks = Normalizer.normalize(value, Normalizer.Form.NFD).replaceAll("\\p{M}", "");
        return noMarks.replace('\u0111', 'd').replace('\u0110', 'D').toLowerCase(Locale.ROOT).trim();
    }

    public static String pattern(String value) {
        String escaped = normalize(value).replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_");
        return "%" + escaped + "%";
    }

    public static Expression<String> of(CriteriaBuilder cb, Expression<String> column) {
        return cb.function("search_text", String.class, column);
    }
}
