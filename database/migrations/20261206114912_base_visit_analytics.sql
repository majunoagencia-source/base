create table public.analytics_events (
 id uuid primary key,
 occurred_at timestamptz not null default now(),
 visitor_hash text not null check(visitor_hash ~ '^[a-f0-9]{64}$'),
 session_hash text not null check(session_hash ~ '^[a-f0-9]{64}$'),
 path text not null check(length(path) between 1 and 180 and path ~ '^/[a-zA-Z0-9/_-]*$'),
 source text not null check(source in ('direct','google','bing','instagram','facebook','whatsapp','youtube','other'))
);
create index analytics_events_time on public.analytics_events(occurred_at);
alter table public.analytics_events enable row level security;
revoke all on public.analytics_events from public,anon,authenticated;
grant select on public.analytics_events to authenticated;
grant all on public.analytics_events to service_role;
create policy analytics_admin_read on public.analytics_events for select to authenticated
 using((select base_private.has_role(array['admin','superadmin'])));
create table public.analytics_limits (
 key text primary key check(key ~ '^[a-f0-9]{64}$'),
 hits integer not null default 1,
 expires_at timestamptz not null
);
alter table public.analytics_limits enable row level security;
revoke all on public.analytics_limits from public,anon,authenticated;
grant all on public.analytics_limits to service_role;
create index analytics_limits_expiry on public.analytics_limits(expires_at);
create table public.analytics_settings (
 id boolean primary key default true check(id),
 started_at timestamptz not null default now()
);
insert into public.analytics_settings(id) values(true);
alter table public.analytics_settings enable row level security;
revoke all on public.analytics_settings from public,anon,authenticated;
grant select on public.analytics_settings to authenticated;
grant all on public.analytics_settings to service_role;
create policy analytics_settings_admin on public.analytics_settings for select to authenticated
 using((select base_private.has_role(array['admin','superadmin'])));
create function public.analytics_record(p_id uuid,p_visitor text,p_session text,p_path text,p_source text,p_minute_key text,p_day_key text)
returns boolean language plpgsql security invoker set search_path='' as $$
declare minute_hits integer; day_hits integer;
begin
 insert into public.analytics_limits(key,expires_at) values(p_minute_key,now()+interval '2 minutes')
 on conflict(key) do update set hits=public.analytics_limits.hits+1 returning hits into minute_hits;
 if minute_hits>120 then return false; end if;
 insert into public.analytics_limits(key,expires_at) values(p_day_key,now()+interval '2 days')
 on conflict(key) do update set hits=public.analytics_limits.hits+1 returning hits into day_hits;
 if day_hits>5000 then return false; end if;
 insert into public.analytics_events(id,visitor_hash,session_hash,path,source) values(p_id,p_visitor,p_session,p_path,p_source) on conflict(id) do nothing;
 return true;
end $$;
revoke all on function public.analytics_record(uuid,text,text,text,text,text,text) from public,anon,authenticated;
grant execute on function public.analytics_record(uuid,text,text,text,text,text,text) to service_role;
create function public.analytics_report(p_days integer default 30) returns jsonb
language plpgsql stable security invoker set search_path='' as $$
declare result jsonb; today date := (now() at time zone 'America/Sao_Paulo')::date;
begin
 if not base_private.has_role(array['admin','superadmin']) then raise exception 'Access denied' using errcode='42501'; end if;
 if p_days not in (1,7,30) then raise exception 'Invalid period'; end if;
 with bounded as (
   select *, (occurred_at at time zone 'America/Sao_Paulo')::date as day
   from public.analytics_events
   where occurred_at >= ((today-29)::timestamp at time zone 'America/Sao_Paulo') and occurred_at<=now()
 ), selected as (select * from bounded where day>=today-(p_days-1)),
 first_visit as (select distinct on(session_hash) session_hash,source from selected order by session_hash,occurred_at,id)
 select jsonb_build_object(
  'started_at',(select started_at from public.analytics_settings where id),
  'generated_at',now(),'days',p_days,
  'periods',(select jsonb_agg(jsonb_build_object('days',n,'visits',(select count(distinct session_hash) from bounded where day>=today-(n-1)), 'visitors',(select count(distinct visitor_hash) from bounded where day>=today-(n-1)), 'views',(select count(*) from bounded where day>=today-(n-1))) order by n) from unnest(array[1,7,30]) n),
  'daily',(select jsonb_agg(jsonb_build_object('day',d::date,'visits',(select count(distinct session_hash) from selected where day=d::date),'views',(select count(*) from selected where day=d::date)) order by d) from generate_series((today-(p_days-1))::timestamp,today::timestamp,interval '1 day') d),
  'pages',coalesce((select jsonb_agg(to_jsonb(p)) from (select path,count(*) as views,count(distinct session_hash) as visits from selected group by path order by views desc,path limit 10) p),'[]'::jsonb),
  'sources',coalesce((select jsonb_agg(to_jsonb(s)) from (select source,count(*) as visits from first_visit group by source order by visits desc,source) s),'[]'::jsonb)
 ) into result;
 return result;
end $$;
revoke all on function public.analytics_report(integer) from public,anon;
grant execute on function public.analytics_report(integer) to authenticated;
-- Daily retention cleanup. No identifiers are retained beyond this window in these tables.
create extension if not exists pg_cron with schema pg_catalog;
select cron.schedule('base-analytics-retention','15 4 * * *',$job$
 delete from public.analytics_events where occurred_at < now()-interval '90 days';
 delete from public.analytics_limits where expires_at < now();
$job$);
