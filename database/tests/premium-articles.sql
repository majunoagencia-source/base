begin;
insert into auth.users(id,email) values('00000000-0000-4000-a000-000000000001','premium-test@example.invalid');
insert into public.articles(slug,title,section,author_id,author_name,status,access_level,published_at,body)
values('premium-test','Premium test','historia','00000000-0000-4000-a000-000000000001','Autor real','published','premium',now()-interval '1 day','[{"type":"p","text":"SEGREDO DO ARTIGO"}]'),
('draft-test','Draft test','historia','00000000-0000-4000-a000-000000000001','Autor real','draft','premium',null,'[{"type":"p","text":"RASCUNHO"}]'),
('scheduled-test','Scheduled test','historia','00000000-0000-4000-a000-000000000001','Autor real','published','premium',now()+interval '1 day','[{"type":"p","text":"AGENDADO"}]');
set local role anon;
do $$ declare preview jsonb; begin
 preview:=public.article_preview('premium-test');
 if preview->>'title'<>'Premium test' then raise exception 'Missing preview'; end if;
 if preview ? 'body' or preview ? 'editorial_note' or preview ? 'author_id' or preview::text like '%SEGREDO%' then raise exception 'Private data in preview'; end if;
 if public.article_preview('draft-test') is not null or public.article_preview('scheduled-test') is not null then raise exception 'Unpublished metadata leak'; end if;
 if exists(select 1 from public.articles where slug='premium-test') then raise exception 'Anonymous read premium'; end if;
 begin perform base_private.has_role(array['admin']); raise exception 'Anon helper opened'; exception when insufficient_privilege then null; end;
end $$;
reset role;
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-a000-000000000001","role":"authenticated"}',true);
do $$ begin
 if exists(select 1 from public.articles where slug='premium-test') then raise exception 'Free member read premium'; end if;
end $$;
reset role;
insert into public.plans(id,name,interval) values('00000000-0000-4000-a000-000000000010','Premium test','month');
insert into public.subscriptions(user_id,plan_id,provider_subscription_id,provider_customer_id,status,current_period_end,last_event_created)
values('00000000-0000-4000-a000-000000000001','00000000-0000-4000-a000-000000000010','mp:premium-test','test','active',now()+interval '1 day',1);
set local role authenticated;
do $$ begin
 if not exists(select 1 from public.articles where slug='premium-test' and body::text like '%SEGREDO%') then raise exception 'Subscriber cannot read'; end if;
 if exists(select 1 from public.articles where slug in ('draft-test','scheduled-test')) then raise exception 'Subscriber read unpublished'; end if;
end $$;
reset role;
update public.subscriptions set current_period_end=now()-interval '1 second' where provider_subscription_id='mp:premium-test';
set local role authenticated;
do $$ begin
 if exists(select 1 from public.articles where slug='premium-test') then raise exception 'Expired subscription read premium'; end if;
end $$;
reset role;
rollback;
select 'Premium articles: metadata-only preview, no draft/scheduled leaks, free member denied, subscriber allowed, expired denied; fixtures rolled back' as result;
