-- ======================================================================
-- Aviary Online — schema + RLS
-- ----------------------------------------------------------------------
-- The privacy model has three layers:
--   1. match_state holds the full authoritative game state. NO client can
--      read it (no select policy). Only the edge functions (service role,
--      which bypasses RLS) ever touch it.
--   2. player_views holds one redacted snapshot per player. A row is
--      readable ONLY by its owner (auth.uid() = user_id). This is what the
--      client subscribes to over Realtime, so a phone literally never
--      receives another player's hand or secret bonus.
--   3. All mutations go through edge functions. Clients have SELECT-only
--      access to the tables they're allowed to see, and never write.
--
-- Order matters: tables are created BEFORE the is_member() helper and the
-- policies that reference them, so nothing points at a table that doesn't
-- exist yet.
-- ======================================================================

-- ---- TABLES ----------------------------------------------------------

-- MATCHES
create table if not exists public.matches (
  id          uuid primary key default gen_random_uuid(),
  room_code   text unique not null,
  mode        text not null check (mode in ('rush','standard')),
  status      text not null default 'lobby' check (status in ('lobby','active','done')),
  host        uuid references auth.users(id) on delete set null,
  created_at  timestamptz not null default now()
);

-- MATCH PLAYERS (lobby roster)
create table if not exists public.match_players (
  match_id      uuid not null references public.matches(id) on delete cascade,
  user_id       uuid not null references auth.users(id) on delete cascade,
  seat          int,
  display_name  text not null,
  avatar        text not null default '🐦',
  ready         boolean not null default false,
  joined_at     timestamptz not null default now(),
  primary key (match_id, user_id)
);

-- MATCH STATE (server-only source of truth)
create table if not exists public.match_state (
  match_id    uuid primary key references public.matches(id) on delete cascade,
  state       jsonb not null,
  version     int not null default 0,
  updated_at  timestamptz not null default now()
);

-- PLAYER VIEWS (per-seat redacted snapshots)
create table if not exists public.player_views (
  match_id    uuid not null references public.matches(id) on delete cascade,
  user_id     uuid not null references auth.users(id) on delete cascade,
  seat        int not null,
  view        jsonb not null,
  version     int not null default 0,
  updated_at  timestamptz not null default now(),
  primary key (match_id, user_id)
);

-- PROFILES (optional: display names across matches)
create table if not exists public.profiles (
  id            uuid primary key references auth.users(id) on delete cascade,
  display_name  text not null,
  avatar        text not null default '🐦',
  created_at    timestamptz not null default now()
);

-- ---- MEMBERSHIP HELPER ----------------------------------------------
-- Defined AFTER match_players exists so the reference resolves.
create or replace function public.is_member(m uuid)
returns boolean language sql security definer stable as $$
  select exists (select 1 from public.match_players mp where mp.match_id = m and mp.user_id = auth.uid());
$$;

-- ---- ROW LEVEL SECURITY ---------------------------------------------

alter table public.matches enable row level security;
drop policy if exists "members read match" on public.matches;
create policy "members read match" on public.matches
  for select to authenticated using (public.is_member(id));

alter table public.match_players enable row level security;
drop policy if exists "members read roster" on public.match_players;
create policy "members read roster" on public.match_players
  for select to authenticated using (public.is_member(match_id));

alter table public.match_state enable row level security;
-- NO policies -> every client select/insert/update is denied by RLS.
-- Only the service role (edge functions) can read or write this table.

alter table public.player_views enable row level security;
drop policy if exists "read own view" on public.player_views;
-- You can read ONLY your own view row. Realtime honours this, so the
-- websocket only ever streams you your own redacted snapshot.
create policy "read own view" on public.player_views
  for select to authenticated using (user_id = auth.uid());

alter table public.profiles enable row level security;
drop policy if exists "read any profile" on public.profiles;
drop policy if exists "write own profile" on public.profiles;
drop policy if exists "update own profile" on public.profiles;
create policy "read any profile" on public.profiles
  for select to authenticated using (true);
create policy "write own profile" on public.profiles
  for insert to authenticated with check (auth.uid() = id);
create policy "update own profile" on public.profiles
  for update to authenticated using (auth.uid() = id);

-- ---- REALTIME --------------------------------------------------------
-- Broadcast row changes on the tables clients subscribe to. Wrapped so
-- re-running the script doesn't error if a table is already in the
-- publication. (match_state is deliberately NOT published.)
do $$
begin
  begin execute 'alter publication supabase_realtime add table public.matches'; exception when duplicate_object then null; end;
  begin execute 'alter publication supabase_realtime add table public.match_players'; exception when duplicate_object then null; end;
  begin execute 'alter publication supabase_realtime add table public.player_views'; exception when duplicate_object then null; end;
end $$;
