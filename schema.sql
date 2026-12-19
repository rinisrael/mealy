-- Mealy schema. Run once in Supabase > SQL Editor.

create table if not exists public.pantry (
  id         bigint generated always as identity primary key,
  name       text    not null,
  qty        numeric not null default 0,
  unit       text    not null default 'pcs',
  updated_at timestamptz not null default now(),
  unique (name, unit)
);

create table if not exists public.recipes (
  id         bigint generated always as identity primary key,
  name       text  not null unique,
  status     text  not null default 'pending'
             check (status in ('pending','approved','rejected')),
  data       jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.app_state (
  key        text primary key,
  value      jsonb not null,
  updated_at timestamptz not null default now()
);

create table if not exists public.photos (
  slug       text primary key,
  data_url   text not null,
  updated_at timestamptz not null default now()
);

alter table public.pantry    enable row level security;
alter table public.recipes   enable row level security;
alter table public.app_state enable row level security;
alter table public.photos    enable row level security;

grant select, insert, update, delete on public.pantry, public.recipes, public.app_state, public.photos to anon, authenticated;
grant usage, select on all sequences in schema public to anon, authenticated;

create policy "anon all pantry"    on public.pantry    for all to anon using (true) with check (true);
create policy "anon all recipes"   on public.recipes   for all to anon using (true) with check (true);
create policy "anon all app_state" on public.app_state for all to anon using (true) with check (true);
create policy "anon all photos"    on public.photos    for all to anon using (true) with check (true);

create policy "auth all pantry"    on public.pantry    for all to authenticated using (true) with check (true);
create policy "auth all recipes"   on public.recipes   for all to authenticated using (true) with check (true);
create policy "auth all app_state" on public.app_state for all to authenticated using (true) with check (true);
create policy "auth all photos"    on public.photos    for all to authenticated using (true) with check (true);
