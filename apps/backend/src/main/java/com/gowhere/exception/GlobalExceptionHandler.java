package com.gowhere.exception;

import com.gowhere.filter.RequestIdFilter;
import com.gowhere.common.response.ApiResponse;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.ConstraintViolationException;
import java.util.LinkedHashMap;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.context.request.ServletWebRequest;
import org.springframework.web.context.request.WebRequest;
import org.springframework.web.servlet.mvc.method.annotation.ResponseEntityExceptionHandler;

@RestControllerAdvice
public class GlobalExceptionHandler extends ResponseEntityExceptionHandler {
    private static final Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);

    @Override
    protected ResponseEntity<Object> handleMethodArgumentNotValid(MethodArgumentNotValidException exception,
            HttpHeaders headers, HttpStatusCode status, WebRequest request) {
        Map<String, String> fields = new LinkedHashMap<>();
        exception.getBindingResult().getFieldErrors().forEach(error ->
                fields.putIfAbsent(error.getField(), error.getDefaultMessage()));
        return failure(status, headers, "VALIDATION_FAILED", "Request validation failed", servletRequest(request), fields);
    }

    @Override
    protected ResponseEntity<Object> handleHttpMessageNotReadable(HttpMessageNotReadableException exception,
            HttpHeaders headers, HttpStatusCode status, WebRequest request) {
        return failure(status, headers, "INVALID_BODY", "Malformed request body", servletRequest(request), Map.of());
    }

    @Override
    protected ResponseEntity<Object> handleExceptionInternal(Exception exception, Object body, HttpHeaders headers,
            HttpStatusCode status, WebRequest request) {
        HttpStatus knownStatus = HttpStatus.resolve(status.value());
        return failure(status, headers, knownStatus == null ? "HTTP_ERROR" : knownStatus.name(),
                knownStatus == null ? "Request failed" : knownStatus.getReasonPhrase(), servletRequest(request), Map.of());
    }

    @ExceptionHandler(ConstraintViolationException.class)
    ResponseEntity<Object> constraintViolation(ConstraintViolationException exception, HttpServletRequest request) {
        Map<String, String> fields = new LinkedHashMap<>();
        exception.getConstraintViolations().forEach(error ->
                fields.putIfAbsent(error.getPropertyPath().toString(), error.getMessage()));
        return failure(HttpStatus.BAD_REQUEST, HttpHeaders.EMPTY, "VALIDATION_FAILED",
                "Request validation failed", request, fields);
    }

    @ExceptionHandler(AccessDeniedException.class)
    ResponseEntity<Object> forbidden(HttpServletRequest request) {
        return failure(HttpStatus.FORBIDDEN, HttpHeaders.EMPTY, "FORBIDDEN", "Access denied", request, Map.of());
    }

    @ExceptionHandler(AuthFailure.class)
    ResponseEntity<Object> authenticationFailure(AuthFailure exception, HttpServletRequest request) {
        var headers = new HttpHeaders();
        headers.setCacheControl("no-store");
        return failure(exception.status(), headers, exception.code(), exception.getMessage(), request, Map.of());
    }

    @ExceptionHandler(Exception.class)
    ResponseEntity<Object> unexpected(Exception exception, HttpServletRequest request) {
        log.atError().addKeyValue("exceptionType", exception.getClass().getName()).log("Unexpected API failure");
        return failure(HttpStatus.INTERNAL_SERVER_ERROR, HttpHeaders.EMPTY, "INTERNAL_ERROR",
                "Unexpected server error", request, Map.of());
    }

    private static ResponseEntity<Object> failure(HttpStatusCode status, HttpHeaders headers, String code,
            String message, HttpServletRequest request, Map<String, String> fields) {
        return ResponseEntity.status(status).headers(headers)
                .body(ApiResponse.failure(code, message, (String) request.getAttribute(RequestIdFilter.KEY), fields));
    }

    private static HttpServletRequest servletRequest(WebRequest request) {
        return ((ServletWebRequest) request).getRequest();
    }
}
