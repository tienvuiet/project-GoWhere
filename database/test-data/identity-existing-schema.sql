CREATE TABLE public.users (
    id UUID PRIMARY KEY, email VARCHAR(254) NOT NULL, display_name VARCHAR(100) NOT NULL,
    password_hash VARCHAR(255) NOT NULL, status VARCHAR(20) NOT NULL DEFAULT 'PENDING',
    deleted_at TIMESTAMPTZ, last_login_at TIMESTAMPTZ
);
CREATE UNIQUE INDEX uq_users_email_lower ON public.users (lower(email));
CREATE TABLE public.user_roles (
    user_id UUID NOT NULL REFERENCES public.users(id), role VARCHAR(20) NOT NULL,
    PRIMARY KEY (user_id, role), CHECK (role IN ('USER','MODERATOR','ADMIN'))
);
CREATE TABLE public.group_members (
    user_id UUID NOT NULL REFERENCES public.users(id), group_id UUID NOT NULL,
    role VARCHAR(20) NOT NULL, status VARCHAR(20) NOT NULL,
    PRIMARY KEY (group_id, user_id)
);