-- Fail instead of silently backfilling only the users visible through an RLS policy.
SET LOCAL row_security = off;

DO $migration$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_catalog.pg_class AS users
        JOIN pg_catalog.pg_constraint AS pk ON pk.conrelid = users.oid
        JOIN pg_catalog.pg_attribute AS id ON id.attrelid = users.oid
        WHERE users.oid = pg_catalog.to_regclass('public.users')
          AND users.relkind IN ('r', 'p')
          AND id.attname = 'id' AND NOT id.attisdropped
          AND id.atttypid = 'pg_catalog.uuid'::pg_catalog.regtype
          AND pk.contype = 'p' AND pk.conkey = ARRAY[id.attnum]
    ) THEN
        RAISE EXCEPTION 'V002 requires an existing public.users table with id UUID as its primary key';
    END IF;
END;
$migration$;

ALTER TABLE public.users ADD COLUMN username VARCHAR(64);

-- Deterministic legacy login handle, not the user's display name.
UPDATE public.users
SET username = 'user_' || pg_catalog.replace(id::text, '-', '')
WHERE username IS NULL;

CREATE UNIQUE INDEX uq_users_username_lower ON public.users (pg_catalog.lower(username));

ALTER TABLE public.users
    ADD CONSTRAINT chk_users_username_normalized CHECK (
        username <> ''
        AND username COLLATE "C" = pg_catalog.lower(username) COLLATE "C"
        AND username !~ '^[[:space:]]|[[:space:]]$'
    ),
    ALTER COLUMN username SET NOT NULL;

COMMENT ON COLUMN public.users.username IS 'Normalized account handle; legacy accounts use user_<UUID without hyphens>. Not the display name.';

CREATE TABLE public.user_sessions (
    id UUID PRIMARY KEY,
    user_id UUID NOT NULL,
    created_at TIMESTAMPTZ NOT NULL,
    last_used_at TIMESTAMPTZ NOT NULL,
    expires_at TIMESTAMPTZ NOT NULL,
    absolute_expires_at TIMESTAMPTZ NOT NULL,
    revoked_at TIMESTAMPTZ,
    revoke_reason VARCHAR,
    user_agent VARCHAR,
    CONSTRAINT fk_user_sessions_user FOREIGN KEY (user_id) REFERENCES public.users (id),
    CONSTRAINT chk_user_sessions_expiration CHECK (
        created_at < expires_at AND expires_at <= absolute_expires_at
    )
);

CREATE INDEX idx_user_sessions_user_id ON public.user_sessions (user_id);
CREATE INDEX idx_user_sessions_expires_at ON public.user_sessions (expires_at);

CREATE TABLE public.refresh_tokens (
    id UUID PRIMARY KEY,
    session_id UUID NOT NULL,
    token_hash VARCHAR(64) NOT NULL,
    issued_at TIMESTAMPTZ NOT NULL,
    expires_at TIMESTAMPTZ NOT NULL,
    revoked_at TIMESTAMPTZ,
    replaced_by_token_id UUID,
    CONSTRAINT uq_refresh_tokens_hash UNIQUE (token_hash),
    -- Also supplies the index for lookups by session_id (the leading column).
    CONSTRAINT uq_refresh_tokens_session_id_id UNIQUE (session_id, id),
    CONSTRAINT fk_refresh_tokens_session FOREIGN KEY (session_id) REFERENCES public.user_sessions (id),
    CONSTRAINT fk_refresh_tokens_replacement FOREIGN KEY (session_id, replaced_by_token_id)
        REFERENCES public.refresh_tokens (session_id, id),
    CONSTRAINT chk_refresh_tokens_hash CHECK (token_hash COLLATE "C" ~ '^[0-9a-f]{64}$'),
    CONSTRAINT chk_refresh_tokens_expiration CHECK (issued_at < expires_at),
    CONSTRAINT chk_refresh_tokens_not_own_replacement CHECK (replaced_by_token_id <> id)
);

CREATE INDEX idx_refresh_tokens_expires_at ON public.refresh_tokens (expires_at);

ALTER TABLE public.user_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.refresh_tokens ENABLE ROW LEVEL SECURITY;

-- Remove direct grants inherited from environment-specific default privileges.
-- Provision runtime privileges and RLS policies separately for the actual backend role.
REVOKE ALL PRIVILEGES ON TABLE public.user_sessions, public.refresh_tokens FROM PUBLIC;

DO $migration$
DECLARE
    api_role name;
BEGIN
    FOR api_role IN SELECT rolname FROM pg_catalog.pg_roles WHERE rolname IN ('anon', 'authenticated')
    LOOP
        EXECUTE pg_catalog.format(
            'REVOKE ALL PRIVILEGES ON TABLE public.user_sessions, public.refresh_tokens FROM %I', api_role
        );
    END LOOP;
END;
$migration$;