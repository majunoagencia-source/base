begin;
insert into auth.users(id,email) values('a2000000-0000-4000-8000-000000000001','analytics-admin@example.test');
insert into public.user_roles(user_id,role) values('a2000000-0000-4000-8000-000000000001','admin');
set local role service_role;
select public.analytics_record('a2000000-0000-4000-8000-000000000011',repeat('a',64),repeat('b',64),'/cursos/analytics-test','whatsapp',repeat('c',64),repeat('d',64));
select public.analytics_record('a2000000-0000-4000-8000-000000000011',repeat('a',64),repeat('b',64),'/cursos/analytics-test','whatsapp',repeat('c',64),repeat('d',64));
select public.analytics_record('a2000000-0000-4000-8000-000000000012',repeat('a',64),repeat('b',64),'/cursos/analytics-test','whatsapp',repeat('c',64),repeat('d',64));
do $$ begin
 if(select count(*) from public.analytics_events where path='/cursos/analytics-test')<>2 then raise exception 'Event replay inflated views';end if;
 update public.analytics_limits set hits=120 where key=repeat('c',64);
 if public.analytics_record('a2000000-0000-4000-8000-000000000013',repeat('a',64),repeat('b',64),'/cursos/analytics-test','whatsapp',repeat('c',64),repeat('d',64)) then raise exception 'Rate limit failed';end if;
end $$;
reset role;
set local role anon;
do $$ begin
 begin perform * from public.analytics_events;raise exception 'Anonymous read allowed';exception when insufficient_privilege then null;end;
 begin perform public.analytics_report(30);raise exception 'Anonymous report allowed';exception when insufficient_privilege then null;end;
 begin perform public.analytics_record('a2000000-0000-4000-8000-000000000014',repeat('a',64),repeat('b',64),'/','direct',repeat('c',64),repeat('d',64));raise exception 'Anonymous insert allowed';exception when insufficient_privilege then null;end;
end $$;
reset role;
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"a2000000-0000-4000-8000-000000000002","role":"authenticated"}',true);
do $$ begin
 if(select count(*) from public.analytics_events)<>0 then raise exception 'Member read private analytics';end if;
 begin perform public.analytics_report(30);raise exception 'Member report allowed';exception when insufficient_privilege then null;end;
 begin insert into public.analytics_events(id,visitor_hash,session_hash,path,source) values('a2000000-0000-4000-8000-000000000015',repeat('a',64),repeat('b',64),'/','direct');raise exception 'Member forged event';exception when insufficient_privilege then null;end;
end $$;
select set_config('request.jwt.claims','{"sub":"a2000000-0000-4000-8000-000000000001","role":"authenticated"}',true);
do $$ declare report jsonb;page jsonb;begin
 report:=public.analytics_report(30);
 select value into page from jsonb_array_elements(report->'pages') where value->>'path'='/cursos/analytics-test';
 if (page->>'views')::integer<>2 or (page->>'visits')::integer<>1 then raise exception 'Session/views aggregation incorrect';end if;
 if jsonb_array_length(report->'daily')<>30 then raise exception 'Missing zero days';end if;
 if(report->'periods'->0->>'visitors')::integer<1 then raise exception 'Missing unique estimate';end if;
 begin perform public.analytics_report(999);raise exception 'Invalid report period accepted';exception when raise_exception then if sqlerrm<>'Invalid period' then raise;end if;end;
end $$;
rollback;
