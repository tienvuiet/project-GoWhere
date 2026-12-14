package com.gowhere.common.enums;

public enum UserRole {
    USER, MODERATOR, ADMIN;

    public String authority() { return "ROLE_" + name(); }
}