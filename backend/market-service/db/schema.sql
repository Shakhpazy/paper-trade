-- Market Service database schema
--
-- This file documents the PostgreSQL table owned by the Market Service.
-- It is not executed automatically. Run it before portfolio-service/db/schema.sql,
-- because holdings, transactions, and watchlist reference assets.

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
