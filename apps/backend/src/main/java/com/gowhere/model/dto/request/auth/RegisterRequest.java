package com.gowhere.model.dto.request.auth;

import com.fasterxml.jackson.annotation.JsonAnySetter;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record RegisterRequest(@NotBlank @Email @Size(max=254) String email, @NotBlank @Size(max=64) String username,
        @Size(max=100) String displayName, @NotBlank @Size(min=12,max=72) String password) {
    @JsonAnySetter public void unexpected(String name, Object ignored) { throw new IllegalArgumentException("Unknown registration field"); }
    @Override public String toString() { return "Register[redacted]"; }
}