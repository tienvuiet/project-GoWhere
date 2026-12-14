package com.gowhere.exception;

import org.springframework.http.HttpStatus;

public final class AuthFailure extends RuntimeException {
    private final HttpStatus status;
    private final String code;

    public AuthFailure(HttpStatus status, String code, String message) {
        super(message);
        this.status = status;
        this.code = code;
    }

    public HttpStatus status() { return status; }
    public String code() { return code; }

    public static AuthFailure credentials() {
        return new AuthFailure(HttpStatus.UNAUTHORIZED, "INVALID_CREDENTIALS", "Invalid credentials");
    }

}