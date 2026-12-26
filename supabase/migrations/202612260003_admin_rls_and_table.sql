-- Administrator allowlist table and defense-in-depth Postgres RLS
-- Preserves all existing primary keys, tokens, and visitor analytics records.

create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text,
  role text not null default 'admin',
  created_at timestamptz not null default now()
);

-- Seed verified existing owner account if present in auth.users
insert into public.admin_users (user_id, email, role)
select id, email, 'admin'
from auth.users
where id = 'd7d01948-c47d-4549-b61e-ec778db9d5ae'
on conflict (user_id) do nothing;

alter table public.admin_users enable row level security;
alter table public.admin_users force row level security;

revoke all on public.admin_users from public, anon, authenticated;
grant select (user_id, role) on public.admin_users to authenticated;

drop policy if exists "admin_users_read_own" on public.admin_users;
create policy "admin_users_read_own"
  on public.admin_users
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

-- Replace deny-all authenticated policies with strict admin-only SELECT RLS;
-- anon remains completely blocked from individual visitor and analytics tables.
revoke all on public.analytics_visitors,
  public.analytics_sessions,
  public.analytics_daily_stats,
  public.analytics_daily_visitors
from public, anon, authenticated;

grant select on public.analytics_visitors,
  public.analytics_sessions,
  public.analytics_daily_stats,
  public.analytics_daily_visitors
to authenticated;

drop policy if exists "deny_client_visitors" on public.analytics_visitors;
drop policy if exists "deny_anon_visitors" on public.analytics_visitors;
drop policy if exists "admins_read_visitors" on public.analytics_visitors;
create policy "deny_anon_visitors"
  on public.analytics_visitors
  for all
  to anon
  using (false)
  with check (false);
create policy "admins_read_visitors"
  on public.analytics_visitors
  for select
  to authenticated
  using (
    exists (
      select 1 from public.admin_users au
      where au.user_id = (select auth.uid())
    )
  );

drop policy if exists "deny_client_sessions" on public.analytics_sessions;
drop policy if exists "deny_anon_sessions" on public.analytics_sessions;
drop policy if exists "admins_read_sessions" on public.analytics_sessions;
create policy "deny_anon_sessions"
  on public.analytics_sessions
  for all
  to anon
  using (false)
  with check (false);
create policy "admins_read_sessions"
  on public.analytics_sessions
  for select
  to authenticated
  using (
    exists (
      select 1 from public.admin_users au
      where au.user_id = (select auth.uid())
    )
  );

drop policy if exists "deny_client_daily_stats" on public.analytics_daily_stats;
drop policy if exists "deny_anon_daily_stats" on public.analytics_daily_stats;
drop policy if exists "admins_read_daily_stats" on public.analytics_daily_stats;
create policy "deny_anon_daily_stats"
  on public.analytics_daily_stats
  for all
  to anon
  using (false)
  with check (false);
create policy "admins_read_daily_stats"
  on public.analytics_daily_stats
  for select
  to authenticated
  using (
    exists (
      select 1 from public.admin_users au
      where au.user_id = (select auth.uid())
    )
  );

drop policy if exists "deny_client_daily_visitors" on public.analytics_daily_visitors;
drop policy if exists "deny_anon_daily_visitors" on public.analytics_daily_visitors;
drop policy if exists "admins_read_daily_visitors" on public.analytics_daily_visitors;
create policy "deny_anon_daily_visitors"
  on public.analytics_daily_visitors
  for all
  to anon
  using (false)
  with check (false);
create policy "admins_read_daily_visitors"
  on public.analytics_daily_visitors
  for select
  to authenticated
  using (
    exists (
      select 1 from public.admin_users au
      where au.user_id = (select auth.uid())
    )
  );
