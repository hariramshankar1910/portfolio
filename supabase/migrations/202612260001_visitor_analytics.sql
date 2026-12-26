-- Persistent shared visitor analytics schema with 30-day individual retention
-- and permanent aggregate history (IST / Asia/Kolkata buckets).

create extension if not exists pg_cron;

create table if not exists public.analytics_summary (
  id smallint primary key default 1 check (id = 1),
  total_views bigint not null default 0,
  unique_visitors bigint not null default 0,
  returning_visits bigint not null default 0,
  total_resume_downloads bigint not null default 0,
  total_contact_clicks bigint not null default 0,
  updated_at timestamptz not null default now()
);

insert into public.analytics_summary (id)
values (1)
on conflict (id) do nothing;

create table if not exists public.analytics_daily_stats (
  stat_date date not null,
  platform text not null,
  views bigint not null default 0,
  unique_visitors bigint not null default 0,
  returning_visits bigint not null default 0,
  resume_downloads bigint not null default 0,
  contact_clicks bigint not null default 0,
  primary key (stat_date, platform)
);

create table if not exists public.analytics_visitors (
  visitor_id text primary key,
  first_seen_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  total_visits integer not null default 0,
  last_platform text not null default 'Direct',
  last_device_type text not null default 'Desktop',
  last_browser text not null default 'Unknown',
  last_os text not null default 'Unknown',
  resume_downloads integer not null default 0,
  projects_viewed text[] not null default '{}'::text[],
  contact_clicks integer not null default 0,
  last_duration_seconds integer not null default 0,
  authorized_identity jsonb,
  is_owner_excluded boolean not null default false
);

create table if not exists public.analytics_sessions (
  id bigint generated always as identity primary key,
  session_key text not null unique,
  visitor_id text not null references public.analytics_visitors (visitor_id) on delete cascade,
  started_at timestamptz not null default now(),
  last_heartbeat_at timestamptz not null default now(),
  duration_seconds integer not null default 0 check (duration_seconds >= 0),
  is_returning boolean not null default false,
  platform text not null default 'Direct',
  referrer_host text,
  utm_source text,
  utm_medium text,
  utm_campaign text,
  device_type text not null default 'Desktop',
  browser text not null default 'Unknown',
  os text not null default 'Unknown',
  resume_downloaded boolean not null default false,
  projects_viewed text[] not null default '{}'::text[],
  contact_clicks integer not null default 0 check (contact_clicks >= 0),
  is_owner boolean not null default false
);

create table if not exists public.analytics_daily_visitors (
  stat_date date not null,
  visitor_id text not null,
  primary key (stat_date, visitor_id)
);

-- Indexes tuned for dashboard analytics queries and retention pruning
create index if not exists analytics_visitors_last_seen_idx
  on public.analytics_visitors (last_seen_at desc);

create index if not exists analytics_visitors_platform_idx
  on public.analytics_visitors (last_platform);

create index if not exists analytics_sessions_visitor_idx
  on public.analytics_sessions (visitor_id, started_at desc);

create index if not exists analytics_sessions_started_idx
  on public.analytics_sessions (started_at desc);

create index if not exists analytics_sessions_active_idx
  on public.analytics_sessions (last_heartbeat_at desc)
  where is_owner = false;

create index if not exists analytics_daily_stats_date_idx
  on public.analytics_daily_stats (stat_date desc);

-- Row Level Security: zero direct client access to individual visitor records
alter table public.analytics_summary enable row level security;
alter table public.analytics_summary force row level security;
alter table public.analytics_daily_stats enable row level security;
alter table public.analytics_daily_stats force row level security;
alter table public.analytics_visitors enable row level security;
alter table public.analytics_visitors force row level security;
alter table public.analytics_sessions enable row level security;
alter table public.analytics_sessions force row level security;
alter table public.analytics_daily_visitors enable row level security;
alter table public.analytics_daily_visitors force row level security;

revoke all on public.analytics_summary,
  public.analytics_daily_stats,
  public.analytics_visitors,
  public.analytics_sessions,
  public.analytics_daily_visitors
from public, anon, authenticated;

grant select (id, total_views) on public.analytics_summary to anon, authenticated;

drop policy if exists "public_read_total_views" on public.analytics_summary;
create policy "public_read_total_views"
  on public.analytics_summary
  for select
  to anon, authenticated
  using (true);

drop policy if exists "deny_client_daily_stats" on public.analytics_daily_stats;
create policy "deny_client_daily_stats"
  on public.analytics_daily_stats
  for all
  to anon, authenticated
  using (false)
  with check (false);

drop policy if exists "deny_client_visitors" on public.analytics_visitors;
create policy "deny_client_visitors"
  on public.analytics_visitors
  for all
  to anon, authenticated
  using (false)
  with check (false);

drop policy if exists "deny_client_sessions" on public.analytics_sessions;
create policy "deny_client_sessions"
  on public.analytics_sessions
  for all
  to anon, authenticated
  using (false)
  with check (false);

drop policy if exists "deny_client_daily_visitors" on public.analytics_daily_visitors;
create policy "deny_client_daily_visitors"
  on public.analytics_daily_visitors
  for all
  to anon, authenticated
  using (false)
  with check (false);

-- Atomic visit recording (deduplicates StrictMode calls via unique session_key)
create or replace function public.record_portfolio_visit(
  p_visitor_id text,
  p_session_key text,
  p_platform text default 'Direct',
  p_referrer_host text default null,
  p_utm_source text default null,
  p_utm_medium text default null,
  p_utm_campaign text default null,
  p_device_type text default 'Desktop',
  p_browser text default 'Unknown',
  p_os text default 'Unknown',
  p_authorized_identity jsonb default null
)
returns jsonb
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
declare
  v_today date := (now() at time zone 'Asia/Kolkata')::date;
  v_existing_visits integer := 0;
  v_is_brand_new_visitor boolean := false;
  v_is_returning boolean := false;
  v_inserted_session_id bigint;
  v_daily_visitor_added integer := 0;
  v_total_views bigint := 0;
  v_total_visits integer := 0;
  v_first_seen timestamptz;
  v_last_seen timestamptz;
begin
  if coalesce(trim(p_visitor_id), '') = '' or coalesce(trim(p_session_key), '') = '' then
    raise exception 'visitor_id and session_key are required';
  end if;

  select total_visits
    into v_existing_visits
  from public.analytics_visitors
  where visitor_id = p_visitor_id
  for update;

  if not found then
    v_is_brand_new_visitor := true;
    v_is_returning := false;

    insert into public.analytics_visitors (
      visitor_id, first_seen_at, last_seen_at, total_visits,
      last_platform, last_device_type, last_browser, last_os, authorized_identity
    )
    values (
      p_visitor_id, now(), now(), 0,
      coalesce(nullif(trim(p_platform), ''), 'Direct'),
      coalesce(nullif(trim(p_device_type), ''), 'Desktop'),
      coalesce(nullif(trim(p_browser), ''), 'Unknown'),
      coalesce(nullif(trim(p_os), ''), 'Unknown'),
      p_authorized_identity
    );
  else
    v_is_returning := v_existing_visits > 0;
  end if;

  insert into public.analytics_sessions (
    session_key, visitor_id, started_at, last_heartbeat_at, duration_seconds,
    is_returning, platform, referrer_host, utm_source, utm_medium, utm_campaign,
    device_type, browser, os, is_owner
  )
  values (
    p_session_key, p_visitor_id, now(), now(), 0,
    v_is_returning,
    coalesce(nullif(trim(p_platform), ''), 'Direct'),
    nullif(trim(coalesce(p_referrer_host, '')), ''),
    nullif(trim(coalesce(p_utm_source, '')), ''),
    nullif(trim(coalesce(p_utm_medium, '')), ''),
    nullif(trim(coalesce(p_utm_campaign, '')), ''),
    coalesce(nullif(trim(p_device_type), ''), 'Desktop'),
    coalesce(nullif(trim(p_browser), ''), 'Unknown'),
    coalesce(nullif(trim(p_os), ''), 'Unknown'),
    false
  )
  on conflict (session_key) do nothing
  returning id into v_inserted_session_id;

  if v_inserted_session_id is not null then
    update public.analytics_visitors
    set
      last_seen_at = now(),
      total_visits = total_visits + 1,
      last_platform = coalesce(nullif(trim(p_platform), ''), 'Direct'),
      last_device_type = coalesce(nullif(trim(p_device_type), ''), 'Desktop'),
      last_browser = coalesce(nullif(trim(p_browser), ''), 'Unknown'),
      last_os = coalesce(nullif(trim(p_os), ''), 'Unknown'),
      authorized_identity = coalesce(p_authorized_identity, authorized_identity)
    where visitor_id = p_visitor_id
    returning total_visits, first_seen_at, last_seen_at
      into v_total_visits, v_first_seen, v_last_seen;

    insert into public.analytics_daily_visitors (stat_date, visitor_id)
    values (v_today, p_visitor_id)
    on conflict (stat_date, visitor_id) do nothing;

    get diagnostics v_daily_visitor_added = row_count;

    update public.analytics_summary
    set
      total_views = total_views + 1,
      unique_visitors = unique_visitors + case when v_is_brand_new_visitor then 1 else 0 end,
      returning_visits = returning_visits + case when v_is_returning then 1 else 0 end,
      updated_at = now()
    where id = 1
    returning total_views into v_total_views;

    insert into public.analytics_daily_stats (
      stat_date, platform, views, unique_visitors, returning_visits
    )
    values (
      v_today,
      coalesce(nullif(trim(p_platform), ''), 'Direct'),
      1,
      v_daily_visitor_added,
      case when v_is_returning then 1 else 0 end
    )
    on conflict (stat_date, platform) do update
    set
      views = public.analytics_daily_stats.views + 1,
      unique_visitors = public.analytics_daily_stats.unique_visitors + v_daily_visitor_added,
      returning_visits = public.analytics_daily_stats.returning_visits + case when v_is_returning then 1 else 0 end;
  else
    -- StrictMode / duplicate session invocation: update heartbeat only, no double-count
    update public.analytics_sessions
    set last_heartbeat_at = now()
    where session_key = p_session_key;

    select total_views into v_total_views from public.analytics_summary where id = 1;
    select total_visits, first_seen_at, last_seen_at
      into v_total_visits, v_first_seen, v_last_seen
    from public.analytics_visitors
    where visitor_id = p_visitor_id;
  end if;

  return jsonb_build_object(
    'deduplicated', v_inserted_session_id is null,
    'totalViews', v_total_views,
    'isReturning', v_is_returning,
    'totalVisits', v_total_visits,
    'firstSeenAt', v_first_seen,
    'lastSeenAt', v_last_seen
  );
end;
$$;

create or replace function public.record_portfolio_heartbeat(
  p_session_key text,
  p_duration_seconds integer default 0
)
returns jsonb
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
declare
  v_clamped integer := greatest(0, least(coalesce(p_duration_seconds, 0), 86400));
  v_visitor_id text;
begin
  update public.analytics_sessions
  set
    last_heartbeat_at = now(),
    duration_seconds = greatest(duration_seconds, v_clamped)
  where session_key = p_session_key
  returning visitor_id into v_visitor_id;

  if v_visitor_id is not null then
    update public.analytics_visitors
    set
      last_seen_at = now(),
      last_duration_seconds = greatest(last_duration_seconds, v_clamped)
    where visitor_id = v_visitor_id;
  end if;

  return jsonb_build_object('ok', true, 'durationSeconds', v_clamped);
end;
$$;

create or replace function public.record_portfolio_event(
  p_visitor_id text,
  p_session_key text,
  p_event_type text,
  p_project_id text default null
)
returns jsonb
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
declare
  v_today date := (now() at time zone 'Asia/Kolkata')::date;
  v_platform text := 'Direct';
  v_clean_project text := nullif(trim(coalesce(p_project_id, '')), '');
begin
  select platform into v_platform
  from public.analytics_sessions
  where session_key = p_session_key;

  v_platform := coalesce(v_platform, 'Direct');

  if p_event_type = 'resume_download' then
    update public.analytics_sessions
    set resume_downloaded = true, last_heartbeat_at = now()
    where session_key = p_session_key;

    update public.analytics_visitors
    set resume_downloads = resume_downloads + 1, last_seen_at = now()
    where visitor_id = p_visitor_id;

    update public.analytics_summary
    set total_resume_downloads = total_resume_downloads + 1, updated_at = now()
    where id = 1;

    insert into public.analytics_daily_stats (stat_date, platform, resume_downloads)
    values (v_today, v_platform, 1)
    on conflict (stat_date, platform) do update
    set resume_downloads = public.analytics_daily_stats.resume_downloads + 1;

  elsif p_event_type = 'contact_click' then
    update public.analytics_sessions
    set contact_clicks = contact_clicks + 1, last_heartbeat_at = now()
    where session_key = p_session_key;

    update public.analytics_visitors
    set contact_clicks = contact_clicks + 1, last_seen_at = now()
    where visitor_id = p_visitor_id;

    update public.analytics_summary
    set total_contact_clicks = total_contact_clicks + 1, updated_at = now()
    where id = 1;

    insert into public.analytics_daily_stats (stat_date, platform, contact_clicks)
    values (v_today, v_platform, 1)
    on conflict (stat_date, platform) do update
    set contact_clicks = public.analytics_daily_stats.contact_clicks + 1;

  elsif p_event_type = 'project_view' and v_clean_project is not null then
    update public.analytics_sessions
    set
      projects_viewed = case
        when v_clean_project = any(projects_viewed) then projects_viewed
        else array_append(projects_viewed, v_clean_project)
      end,
      last_heartbeat_at = now()
    where session_key = p_session_key;

    update public.analytics_visitors
    set
      projects_viewed = case
        when v_clean_project = any(projects_viewed) then projects_viewed
        else array_append(projects_viewed, v_clean_project)
      end,
      last_seen_at = now()
    where visitor_id = p_visitor_id;
  end if;

  return jsonb_build_object('ok', true);
end;
$$;

-- 30-day retention purge for individual records ONLY; aggregate historical stats stay preserved
create or replace function public.purge_expired_analytics()
returns jsonb
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
declare
  v_deleted_sessions integer := 0;
  v_deleted_visitors integer := 0;
  v_deleted_daily integer := 0;
begin
  delete from public.analytics_sessions
  where started_at < now() - interval '30 days';
  get diagnostics v_deleted_sessions = row_count;

  delete from public.analytics_visitors
  where last_seen_at < now() - interval '30 days';
  get diagnostics v_deleted_visitors = row_count;

  delete from public.analytics_daily_visitors
  where stat_date < ((now() at time zone 'Asia/Kolkata')::date - 30);
  get diagnostics v_deleted_daily = row_count;

  return jsonb_build_object(
    'deletedSessions', v_deleted_sessions,
    'deletedVisitors', v_deleted_visitors,
    'deletedDailyMarkers', v_deleted_daily
  );
end;
$$;

-- Restrict RPC execution strictly to server-side service_role
revoke all on function public.record_portfolio_visit(text, text, text, text, text, text, text, text, text, text, jsonb) from public, anon, authenticated;
grant execute on function public.record_portfolio_visit(text, text, text, text, text, text, text, text, text, text, jsonb) to service_role;

revoke all on function public.record_portfolio_heartbeat(text, integer) from public, anon, authenticated;
grant execute on function public.record_portfolio_heartbeat(text, integer) to service_role;

revoke all on function public.record_portfolio_event(text, text, text, text) from public, anon, authenticated;
grant execute on function public.record_portfolio_event(text, text, text, text) to service_role;

revoke all on function public.purge_expired_analytics() from public, anon, authenticated;
grant execute on function public.purge_expired_analytics() to service_role;

-- Schedule daily 30-day retention cleanup via pg_cron at 03:15 UTC (08:45 IST)
select cron.schedule(
  'analytics-30d-retention',
  '15 3 * * *',
  $$ select public.purge_expired_analytics(); $$
);
