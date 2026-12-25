-- NeonDB (Postgres) schema for Sourcream custom auth + watchlist/progress.
-- Run once against the neondb database.

create extension if not exists pgcrypto;

create table if not exists public.users (
  id uuid primary key default gen_random_uuid(),
  username text not null,
  email text not null unique,
  password_hash text not null,
  censor_mature_covers boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.watchlist (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  anime_slug text not null,
  title text not null,
  image text,
  status text not null default 'planned' check (status in ('planned', 'watching', 'watched', 'on_hold', 'dropped')),
  created_at timestamptz not null default now(),
  unique (user_id, anime_slug)
);

create index if not exists watchlist_user_id_created_at_idx
  on public.watchlist (user_id, created_at desc);

-- Status: planned, watching ("On Watch"), watched, on_hold, dropped.

create table if not exists public.watch_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  anime_slug text not null,
  anime_title text not null,
  episode_slug text not null,
  episode_number numeric not null,
  watched_at timestamptz not null default now(),
  completed boolean not null default false,
  unique (user_id, anime_slug, episode_number)
);

create index if not exists watch_progress_user_anime_idx
  on public.watch_progress (user_id, anime_slug, episode_number desc);
