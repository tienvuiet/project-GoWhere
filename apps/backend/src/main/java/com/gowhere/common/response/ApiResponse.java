package com.gowhere.common.response;

import com.fasterxml.jackson.annotation.JsonInclude;
import java.util.Map;

@JsonInclude(JsonInclude.Include.NON_NULL)
public record ApiResponse<T>(T data, PageMeta meta, ErrorBody error) {
    public static <T> ApiResponse<T> success(T data) {
        return new ApiResponse<>(data, null, null);
    }

    public static <T> ApiResponse<T> page(T data, PageMeta meta) {
        return new ApiResponse<>(data, meta, null);
    }

    public static ApiResponse<Void> failure(String code, String message, String requestId,
                                            Map<String, String> fields) {
        return new ApiResponse<>(null, null, new ErrorBody(code, message, requestId, fields));
    }

    public record PageMeta(int page, int size, long totalElements, int totalPages) {}

    @JsonInclude(JsonInclude.Include.NON_EMPTY)
    public record ErrorBody(String code, String message, String requestId, Map<String, String> fields) {}
}
