package com.gowhere.service.impl;

import com.gowhere.common.enums.UserRole;
import com.gowhere.common.util.Sha256;
import com.gowhere.config.AuthProperties;
import com.gowhere.exception.AuthFailure;
import com.gowhere.mapper.IdentityMapper;
import com.gowhere.model.dto.response.auth.CurrentUser;
import com.gowhere.model.dto.response.auth.SessionView;
import com.gowhere.redis.AuthRedis;
import com.gowhere.repository.IdentityRepository;
import com.gowhere.repository.IdentityRepository.Account;
import com.gowhere.repository.IdentityRepository.Session;
import com.gowhere.security.JwtProperties;
import com.gowhere.service.IdentityService;
import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Base64;
import java.util.List;
import java.util.Locale;
import java.util.Objects;
import java.util.UUID;
import org.slf4j.LoggerFactory;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.context.annotation.Profile;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.event.TransactionalEventListener;

@Service
@Profile("!migrate")
public class IdentityServiceImpl implements IdentityService {
    private static final org.slf4j.Logger AUDIT = LoggerFactory.getLogger("gowhere.identity.audit");
    private static final SecureRandom RANDOM = new SecureRandom();
    private final IdentityRepository repo;
    private final AuthRedis redis;
    private final PasswordEncoder passwords;
    private final JwtEncoder encoder;
    private final JwtProperties jwt;
    private final AuthProperties config;
    private final ApplicationEventPublisher events;
    private final String dummy;

    public IdentityServiceImpl(IdentityRepository repo, AuthRedis redis, PasswordEncoder passwords, JwtEncoder encoder,
            JwtProperties jwt, AuthProperties config, ApplicationEventPublisher events) {
        this.repo = repo; this.redis = redis; this.passwords = passwords; this.encoder = encoder;
        this.jwt = jwt; this.config = config; this.events = events;
        this.dummy = passwords.encode(opaque());
    }

    @Transactional
    public CurrentUser register(String email, String username, String displayName, String password, String ip) {
        email = normalize(email); username = normalize(username);
        redis.limit("register", "ip", ip, 10, 3600);
        redis.limit("register", "account", email, 5, 3600);
        if (!username.matches("[a-z0-9_][a-z0-9_.-]{2,63}")) throw invalidInput();
        checkPassword(password);
        if (repo.alreadyUsed(email, username)) throw duplicate();
        String name = displayName == null || displayName.isBlank() ? username : displayName.strip();
        var account = new Account(UUID.randomUUID(), email, username, name, passwords.encode(password), "ACTIVE", null);
        try { repo.insert(account); } catch (DuplicateKeyException e) { throw duplicate(); }
        return IdentityMapper.profile(account, List.of(UserRole.USER));
    }

    @Transactional
    public Grant login(String email, String password, String ip, String agent) {
        email = normalize(email);
        redis.limit("login", "ip", ip, 60, 300);
        redis.limit("login", "account", email, 10, 300);
        var candidate = repo.byEmail(email).orElse(null);
        boolean matches = password.getBytes(StandardCharsets.UTF_8).length <= 72
                && passwords.matches(password, candidate == null ? dummy : candidate.passwordHash());
        if (!matches || candidate == null || !candidate.active()) throw loginFailed();
        var account = repo.account(candidate.id(), true).orElseThrow(this::loginFailed);
        if (!account.active() || !account.passwordHash().equals(candidate.passwordHash())) throw loginFailed();
        var now = now();
        var absolute = now.plus(config.maxLifetime());
        var expiry = min(now.plus(config.refreshExpiration()), absolute);
        var session = new Session(UUID.randomUUID(), account.id(), now, now, expiry, absolute, null, cleanAgent(agent));
        repo.insertSession(session);
        repo.loggedIn(account.id(), now);
        var raw = opaque();
        repo.insertToken(UUID.randomUUID(), session.id(), Sha256.hex(raw), now, expiry);
        audit("LOGIN_SUCCESS", account.id(), session.id());
        return grant(account.id(), session.id(), raw, expiry, now);
    }

    // A null result signals rejection. Reuse revocation must commit before the controller returns 401.
    @Transactional
    public Grant refresh(String raw, String ip) {
        redis.limit("refresh", "ip", ip, 120, 300);
        if (!validOpaque(raw)) return null;
        String hash = Sha256.hex(raw);
        var owner = repo.ownerByHash(hash).orElse(null);
        if (owner == null) return null;
        redis.limit("refresh", "account", owner.toString(), 120, 300);
        var account = repo.account(owner, true).orElse(null);
        var token = repo.token(hash).orElse(null);
        if (account == null || token == null) return null;
        var session = repo.session(owner, token.sessionId(), true).orElse(null);
        var now = now();
        if (session == null || session.revokedAt() != null) return null;
        if (token.replacedBy() != null) {
            revoke(owner, session.id(), now, "TOKEN_REUSE");
            audit("REFRESH_TOKEN_REUSE_DETECTED", owner, session.id());
            return null;
        }
        if (!account.active() || !session.active(now) || token.revokedAt() != null || !token.expiresAt().isAfter(now)) return null;
        var expiry = min(now.plus(config.refreshExpiration()), session.absoluteExpiresAt());
        String next = opaque();
        UUID replacement = UUID.randomUUID();
        repo.insertToken(replacement, session.id(), Sha256.hex(next), now, expiry);
        repo.replace(token.id(), replacement, now);
        events.publishEvent(new AuthRedis.Revocation("refresh", hash, token.expiresAt()));
        repo.touch(session.id(), now, expiry);
        audit("REFRESH_TOKEN_ROTATED", owner, session.id());
        return grant(owner, session.id(), next, expiry, now);
    }

    @Transactional
    public void logout(String raw, UUID bearerUser, UUID bearerSession) {
        UUID user = bearerUser;
        UUID sid = bearerSession;
        String digest = validOpaque(raw) ? Sha256.hex(raw) : null;
        if (user == null && digest != null) user = repo.ownerByHash(digest).orElse(null);
        if (user == null || repo.account(user, true).isEmpty()) return;
        var now = now();
        if (sid == null && digest != null) {
            var token = repo.token(digest).orElse(null);
            if (token != null && token.revokedAt() == null && token.expiresAt().isAfter(now)) sid = token.sessionId();
        }
        if (sid != null && !revoke(user, sid, now, "LOGOUT").isEmpty()) audit("LOGOUT", user, sid);
    }

    @Transactional
    public void logoutAll(UUID user) {
        repo.account(user, true).orElseThrow(AuthFailure::credentials);
        revoke(user, null, now(), "LOGOUT_ALL");
        audit("LOGOUT_ALL", user, null);
    }

    @Transactional(readOnly = true)
    public List<SessionView> sessions(UUID user, UUID current) {
        var now = now();
        return repo.sessions(user).stream().map(s -> IdentityMapper.session(s, current, now)).toList();
    }

    @Transactional
    public void revokeDevice(UUID user, UUID sid) {
        repo.account(user, true).orElseThrow(AuthFailure::credentials);
        repo.session(user, sid, false).orElseThrow(IdentityServiceImpl::notFound);
        if (!revoke(user, sid, now(), "DEVICE_REVOKED").isEmpty()) audit("SESSION_REVOKED", user, sid);
    }

    @Transactional(readOnly = true)
    public CurrentUser me(UUID user) {
        var account = repo.account(user, false).filter(Account::active).orElseThrow(AuthFailure::credentials);
        return IdentityMapper.profile(account, repo.roles(user));
    }

    @Transactional
    public void changePassword(UUID user, String current, String replacement, String ip) {
        redis.limit("password", "ip", ip, 20, 300);
        redis.limit("password", "account", user.toString(), 5, 300);
        checkPassword(replacement);
        var account = repo.account(user, true).filter(Account::active).orElseThrow(AuthFailure::credentials);
        if (current.getBytes(StandardCharsets.UTF_8).length > 72 || !passwords.matches(current, account.passwordHash())) throw AuthFailure.credentials();
        repo.password(user, passwords.encode(replacement));
        revoke(user, null, now(), "PASSWORD_CHANGED");
        audit("PASSWORD_CHANGED", user, null);
    }

    @PreAuthorize("hasRole('ADMIN')")
    @Transactional
    public void changeRole(UUID actor, UUID target, UserRole role, boolean grant) {
        lockAdminAndTarget(actor, target);
        if (role == UserRole.USER && !grant) throw invalidInput();
        int changes = grant ? repo.addRole(target, role) : repo.removeRole(target, role);
        if (changes != 0) {
            revoke(target, null, now(), "ROLE_CHANGED");
            events.publishEvent(new Audit("ROLE_CHANGED", target, null, actor, role.name() + ":" + grant));
        }
    }

    @PreAuthorize("hasRole('ADMIN')")
    @Transactional
    public void suspend(UUID actor, UUID target) {
        lockAdminAndTarget(actor, target);
        repo.suspend(target);
        revoke(target, null, now(), "ACCOUNT_SUSPENDED");
        events.publishEvent(new Audit("ACCOUNT_SUSPENDED", target, null, actor, null));
    }

    private void lockAdminAndTarget(UUID actor, UUID target) {
        if (actor.equals(target)) throw new AccessDeniedException("Self-management is not allowed");
        var first = actor.compareTo(target) < 0 ? actor : target;
        var second = first.equals(actor) ? target : actor;
        var a = repo.account(first, true).orElseThrow(IdentityServiceImpl::notFound);
        var b = repo.account(second, true).orElseThrow(IdentityServiceImpl::notFound);
        if (!(first.equals(actor) ? a : b).active() || !repo.roles(actor).contains(UserRole.ADMIN)) {
            throw new AccessDeniedException("Admin access required");
        }
    }

    private List<Session> revoke(UUID user, UUID sid, Instant now, String reason) {
        var revoked = repo.revoke(user, sid, now, reason);
        for (var s : revoked) {
            events.publishEvent(new AuthRedis.Revocation("session", s.id().toString(), s.expiresAt()));
            for (var t : repo.revokeTokens(s.id(), now)) events.publishEvent(new AuthRedis.Revocation("refresh", t.hash(), t.expiry()));
        }
        return revoked;
    }

    private Grant grant(UUID user, UUID sid, String raw, Instant refreshExpiry, Instant now) {
        var accessExpiry = min(now.plus(config.accessExpiration()), refreshExpiry).truncatedTo(ChronoUnit.SECONDS);
        var authorities = repo.roles(user).stream().map(UserRole::authority).toList();
        var claims = JwtClaimsSet.builder().issuer(jwt.issuer()).audience(List.of(jwt.audience())).subject(user.toString())
                .id(UUID.randomUUID().toString()).issuedAt(now).expiresAt(accessExpiry)
                .claim("sid", sid.toString()).claim("authorities", authorities).build();
        return new Grant(encoder.encode(JwtEncoderParameters.from(JwsHeader.with(MacAlgorithm.HS256).build(), claims)).getTokenValue(),
                raw, accessExpiry, refreshExpiry);
    }

    @TransactionalEventListener
    public void committed(Audit event) {
        AUDIT.atInfo().addKeyValue("event", event.name()).addKeyValue("userId", event.user()).addKeyValue("sessionId", event.sid())
                .addKeyValue("actorId", event.actor()).addKeyValue("change", event.change()).log("Identity event");
    }

    private void audit(String event, UUID user, UUID sid) { events.publishEvent(new Audit(event, user, sid, null, null)); }
    private AuthFailure loginFailed() {
        AUDIT.atWarn().addKeyValue("event", "LOGIN_FAILED").log("Identity event");
        return AuthFailure.credentials();
    }

    private static AuthFailure invalidInput() { return new AuthFailure(HttpStatus.BAD_REQUEST, "VALIDATION_FAILED", "Invalid account data"); }
    private static AuthFailure duplicate() { return new AuthFailure(HttpStatus.CONFLICT, "ACCOUNT_ALREADY_EXISTS", "Email or username already in use"); }
    private static AuthFailure notFound() { return new AuthFailure(HttpStatus.NOT_FOUND, "RESOURCE_NOT_FOUND", "Resource not found"); }
    private static void checkPassword(String password) {
        if (password.length() < 12 || password.getBytes(StandardCharsets.UTF_8).length > 72) throw invalidInput();
    }
    private static String normalize(String text) { return text.strip().toLowerCase(Locale.ROOT); }
    private static Instant now() { return Instant.now().truncatedTo(ChronoUnit.SECONDS); }
    private static Instant min(Instant a, Instant b) { return a.isBefore(b) ? a : b; }
    private static String cleanAgent(String agent) {
        var clean = Objects.toString(agent, "").replaceAll("\\p{Cntrl}", "");
        return clean.substring(0, Math.min(512, clean.length()));
    }
    private static boolean validOpaque(String token) { return token != null && token.matches("[A-Za-z0-9_-]{43}"); }
    private static String opaque() {
        byte[] bytes = new byte[32]; RANDOM.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    public record Audit(String name, UUID user, UUID sid, UUID actor, String change) {}
}