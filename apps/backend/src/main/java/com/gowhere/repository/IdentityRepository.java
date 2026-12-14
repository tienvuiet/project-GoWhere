package com.gowhere.repository;

import com.gowhere.common.enums.UserRole;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.context.annotation.Profile;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Repository;

@Repository
@Profile("!migrate")
public class IdentityRepository {
    private static final String USER = "select id,email,username,display_name,password_hash,status,deleted_at from public.users ";
    private static final RowMapper<Account> ACCOUNT = (rs, n) -> new Account(uuid(rs, "id"), rs.getString("email"),
            rs.getString("username"), rs.getString("display_name"), rs.getString("password_hash"),
            rs.getString("status"), date(rs, "deleted_at"));
    private static final RowMapper<Session> SESSION = (rs, n) -> new Session(uuid(rs, "id"), uuid(rs, "user_id"),
            date(rs, "created_at"), date(rs, "last_used_at"), date(rs, "expires_at"), date(rs, "absolute_expires_at"),
            date(rs, "revoked_at"), rs.getString("user_agent"));
    private final JdbcTemplate db;

    public IdentityRepository(JdbcTemplate db) { this.db = db; }

    public Optional<Account> byEmail(String email) {
        return db.query(USER + "where lower(email)=?", ACCOUNT, email).stream().findFirst();
    }

    public Optional<Account> account(UUID id, boolean lock) {
        return db.query(USER + "where id=?" + (lock ? " for update" : ""), ACCOUNT, id).stream().findFirst();
    }

    public boolean alreadyUsed(String email, String username) {
        return Boolean.TRUE.equals(db.queryForObject("""
                select exists(select 1 from public.users where lower(email)=? or lower(username)=?)
                """, Boolean.class, email, username));
    }

    public void insert(Account a) {
        db.update("insert into public.users(id,email,username,display_name,password_hash,status) values(?,?,?,?,?,?)",
                a.id(), a.email(), a.username(), a.displayName(), a.passwordHash(), a.status());
        addRole(a.id(), UserRole.USER);
    }

    public List<UserRole> roles(UUID userId) {
        return db.query("select role from public.user_roles where user_id=? order by role",
                (rs,n) -> UserRole.valueOf(rs.getString(1)), userId);
    }

    public int addRole(UUID userId, UserRole role) {
        return db.update("insert into public.user_roles(user_id,role) values(?,?) on conflict do nothing", userId, role.name());
    }

    public int removeRole(UUID userId, UserRole role) {
        return db.update("delete from public.user_roles where user_id=? and role=?", userId, role.name());
    }

    public void password(UUID userId, String hash) {
        db.update("update public.users set password_hash=? where id=?", hash, userId);
    }

    public void suspend(UUID userId) {
        db.update("update public.users set status='SUSPENDED' where id=?", userId);
    }

    public void loggedIn(UUID userId, Instant at) {
        db.update("update public.users set last_login_at=? where id=?", ts(at), userId);
    }

    public void insertSession(Session s) {
        db.update("""
                insert into public.user_sessions(id,user_id,created_at,last_used_at,expires_at,absolute_expires_at,user_agent)
                values(?,?,?,?,?,?,?)
                """, s.id(), s.userId(), ts(s.createdAt()), ts(s.lastUsedAt()), ts(s.expiresAt()),
                ts(s.absoluteExpiresAt()), s.userAgent());
    }

    public Optional<UUID> ownerByHash(String hash) {
        return db.query("""
                select s.user_id from public.refresh_tokens t join public.user_sessions s on s.id=t.session_id
                where t.token_hash=?
                """, (rs,n) -> uuid(rs, "user_id"), hash).stream().findFirst();
    }

    public Optional<Token> token(String hash) {
        return db.query("select id,session_id,expires_at,revoked_at,replaced_by_token_id from public.refresh_tokens where token_hash=?",
                (rs,n) -> new Token(uuid(rs,"id"), uuid(rs,"session_id"), date(rs,"expires_at"),
                        date(rs,"revoked_at"), uuid(rs,"replaced_by_token_id")), hash).stream().findFirst();
    }

    public Optional<Session> session(UUID userId, UUID id, boolean lock) {
        return db.query("select * from public.user_sessions where user_id=? and id=?" + (lock ? " for update" : ""),
                SESSION, userId, id).stream().findFirst();
    }

    public List<Session> sessions(UUID userId) {
        return db.query("select * from public.user_sessions where user_id=? order by created_at desc,id limit 100",
                SESSION, userId);
    }

    public boolean active(UUID userId, UUID sid, Instant now) {
        return Boolean.TRUE.equals(db.queryForObject("""
                select exists(select 1 from public.user_sessions s join public.users u on u.id=s.user_id
                where s.id=? and s.user_id=? and s.revoked_at is null and s.expires_at>? and s.absolute_expires_at>?
                and u.status='ACTIVE' and u.deleted_at is null)
                """, Boolean.class, sid, userId, ts(now), ts(now)));
    }

    public void touch(UUID sid, Instant now, Instant expiry) {
        db.update("update public.user_sessions set last_used_at=?,expires_at=? where id=?", ts(now), ts(expiry), sid);
    }

    public void insertToken(UUID id, UUID sid, String hash, Instant now, Instant expiry) {
        db.update("insert into public.refresh_tokens(id,session_id,token_hash,issued_at,expires_at) values(?,?,?,?,?)",
                id, sid, hash, ts(now), ts(expiry));
    }

    public void replace(UUID oldId, UUID newId, Instant now) {
        db.update("update public.refresh_tokens set revoked_at=?,replaced_by_token_id=? where id=?", ts(now), newId, oldId);
    }

    public List<Session> revoke(UUID userId, UUID sid, Instant now, String reason) {
        return sid == null
                ? db.query("update public.user_sessions set revoked_at=?,revoke_reason=? where user_id=? and revoked_at is null returning *",
                        SESSION, ts(now), reason, userId)
                : db.query("update public.user_sessions set revoked_at=?,revoke_reason=? where user_id=? and id=? and revoked_at is null returning *",
                        SESSION, ts(now), reason, userId, sid);
    }

    public List<RevokedToken> revokeTokens(UUID sid, Instant now) {
        return db.query("""
                update public.refresh_tokens set revoked_at=? where session_id=? and revoked_at is null
                returning token_hash, expires_at
                """, (rs,n) -> new RevokedToken(rs.getString(1), date(rs,"expires_at")), ts(now), sid);
    }

    public boolean member(UUID user, UUID group, boolean owner) {
        return Boolean.TRUE.equals(db.queryForObject("""
                select exists(select 1 from public.group_members where user_id=? and group_id=? and status='ACTIVE'
                and (not ? or role='OWNER'))
                """, Boolean.class, user, group, owner));
    }

    private static Timestamp ts(Instant at) { return Timestamp.from(at); }
    private static UUID uuid(ResultSet rs, String name) throws SQLException { return rs.getObject(name, UUID.class); }
    private static Instant date(ResultSet rs, String name) throws SQLException {
        var value = rs.getTimestamp(name);
        return value == null ? null : value.toInstant();
    }

    public record Account(UUID id, String email, String username, String displayName, String passwordHash,
            String status, Instant deletedAt) {
        public boolean active() { return status.equals("ACTIVE") && deletedAt == null; }
        @Override public String toString() { return "Account[id=" + id + ", status=" + status + "]"; }
    }
    public record Session(UUID id, UUID userId, Instant createdAt, Instant lastUsedAt, Instant expiresAt,
            Instant absoluteExpiresAt, Instant revokedAt, String userAgent) {
        public boolean active(Instant now) {
            return revokedAt == null && expiresAt.isAfter(now) && absoluteExpiresAt.isAfter(now);
        }
    }
    public record Token(UUID id, UUID sessionId, Instant expiresAt, Instant revokedAt, UUID replacedBy) {}
    public record RevokedToken(String hash, Instant expiry) {}
}