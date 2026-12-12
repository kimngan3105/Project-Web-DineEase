package com.dineease.common;

import java.time.OffsetDateTime;
import java.util.List;

public record ErrorResponse(int status, String code, String message, List<ApiException.FieldError> fieldErrors,
        String path, OffsetDateTime timestamp) {

    public static ErrorResponse of(int status, String code, String message, List<ApiException.FieldError> fieldErrors,
            String path) {
        return new ErrorResponse(status, code, message, fieldErrors, path, OffsetDateTime.now());
    }
}
