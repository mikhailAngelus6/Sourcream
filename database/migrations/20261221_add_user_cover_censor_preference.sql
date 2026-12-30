alter table public.users
  add column if not exists censor_mature_covers boolean not null default true;
