-- Preserve existing progress rows as completed episodes and track newly opened episodes separately.
alter table public.watch_progress
  add column if not exists completed boolean not null default true;

alter table public.watch_progress
  alter column completed set default false;


do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.watchlist'::regclass
      and conname = 'watchlist_status_check'
  ) then
    alter table public.watchlist
      add constraint watchlist_status_check
      check (status in ('planned', 'watching', 'watched', 'on_hold', 'dropped')) not valid;
  end if;
end;
$$;

alter table public.watchlist validate constraint watchlist_status_check;
