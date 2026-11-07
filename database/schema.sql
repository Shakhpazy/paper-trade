-- Paper Trade database schema
--
-- This file documents the PostgreSQL schema used by the application.
-- It is not executed automatically by the frontend or backend.
--
-- Account creation is handled separately by the existing Supabase Auth
-- trigger, so that trigger is not recreated in this file.

CREATE EXTENSION IF NOT EXISTS pgcrypto; //uuid_generate_v4()

CREATE TABLE public.assets (
    id bigint GENERATED ALWAYS AS IDENTITY NOT NULL,
    symbol character varying NOT NULL UNIQUE,
    name character varying NOT NULL,
    asset_type character varying NOT NULL CHECK (
        asset_type::text = ANY (
            ARRAY['STOCK'::character varying, 'CRYPTO'::character varying]::text[]
        )
    ),
    logo_url text,
    last_price numeric,
    last_price_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now(),
    CONSTRAINT assets_pkey PRIMARY KEY (id)
);

CREATE TABLE public.accounts (
    user_id uuid NOT NULL,
    cash_balance numeric NOT NULL DEFAULT 10000.00 CHECK (
        cash_balance >= 0::numeric
    ),
    created_at timestamp with time zone NOT NULL DEFAULT now(),
    CONSTRAINT accounts_pkey PRIMARY KEY (user_id),
    CONSTRAINT accounts_user_id_fkey
        FOREIGN KEY (user_id) REFERENCES auth.users(id)
);

CREATE TABLE public.holdings (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    user_id uuid NOT NULL,
    asset_id bigint NOT NULL,
    quantity numeric NOT NULL CHECK (quantity > 0::numeric),
    average_cost numeric NOT NULL CHECK (average_cost >= 0::numeric),
    updated_at timestamp with time zone NOT NULL DEFAULT now(),
    CONSTRAINT holdings_pkey PRIMARY KEY (id),
    CONSTRAINT holdings_user_id_fkey
        FOREIGN KEY (user_id) REFERENCES auth.users(id),
    CONSTRAINT holdings_asset_id_fkey
        FOREIGN KEY (asset_id) REFERENCES public.assets(id)
);

CREATE TABLE public.transactions (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    user_id uuid NOT NULL,
    asset_id bigint NOT NULL,
    type character varying NOT NULL CHECK (
        type::text = ANY (
            ARRAY['BUY'::character varying, 'SELL'::character varying]::text[]
        )
    ),
    quantity numeric NOT NULL CHECK (quantity > 0::numeric),
    price_per_unit numeric NOT NULL CHECK (price_per_unit > 0::numeric),
    total_amount numeric NOT NULL CHECK (total_amount > 0::numeric),
    realized_pnl numeric,
    created_at timestamp with time zone NOT NULL DEFAULT now(),
    CONSTRAINT transactions_pkey PRIMARY KEY (id),
    CONSTRAINT transactions_user_id_fkey
        FOREIGN KEY (user_id) REFERENCES auth.users(id),
    CONSTRAINT transactions_asset_id_fkey
        FOREIGN KEY (asset_id) REFERENCES public.assets(id)
);

CREATE TABLE public.watchlist (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    user_id uuid NOT NULL,
    asset_id bigint NOT NULL,
    created_at timestamp with time zone NOT NULL DEFAULT now(),
    CONSTRAINT watchlist_pkey PRIMARY KEY (id),
    CONSTRAINT watchlist_user_id_fkey
        FOREIGN KEY (user_id) REFERENCES auth.users(id),
    CONSTRAINT watchlist_asset_id_fkey
        FOREIGN KEY (asset_id) REFERENCES public.assets(id)
);

CREATE TABLE public.portfolio_snapshots (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    user_id uuid NOT NULL,
    total_value numeric NOT NULL CHECK (total_value >= 0::numeric),
    snapshot_date date NOT NULL,
    recorded_at timestamp with time zone NOT NULL DEFAULT now(),
    CONSTRAINT portfolio_snapshots_pkey PRIMARY KEY (id),
    CONSTRAINT portfolio_snapshots_user_id_fkey
        FOREIGN KEY (user_id) REFERENCES auth.users(id)
);

-- Recommended future constraints for application-level uniqueness:
-- ALTER TABLE public.holdings
--     ADD CONSTRAINT holdings_user_asset_key UNIQUE (user_id, asset_id);
--
-- ALTER TABLE public.watchlist
--     ADD CONSTRAINT watchlist_user_asset_key UNIQUE (user_id, asset_id);
