
create table public.plans (
 id uuid primary key default gen_random_uuid(), name text not null check(char_length(name) between 1 and 100),
 interval text not null check(interval in ('month','year')), price_cents integer check(price_cents>=0),
 currency text not null default 'brl' check(currency='brl'), stripe_price_id text unique,
 benefits text[] not null default '{}', active boolean not null default false
);
create table public.subscriptions (
 id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
 plan_id uuid not null references public.plans(id) on delete restrict,
 provider_subscription_id text not null unique, provider_customer_id text not null,
 status text not null, current_period_end timestamptz not null,
 last_event_created bigint not null, updated_at timestamptz not null default now()
);
create index subscriptions_user_idx on public.subscriptions(user_id,status,current_period_end);
create index subscriptions_plan_idx on public.subscriptions(plan_id);
create table public.billing_events (
 event_id text primary key, type text not null, event_created bigint not null,
 processed_at timestamptz not null default now()
);
create table public.checkout_attempts (
 user_id uuid primary key references auth.users(id) on delete cascade,
 last_attempt timestamptz not null default now()
);
create function public.reserve_checkout(p_user uuid) returns boolean language plpgsql security invoker set search_path='' as $$
declare touched integer;
begin
 insert into public.checkout_attempts(user_id,last_attempt) values(p_user,now())
 on conflict(user_id) do update set last_attempt=now() where public.checkout_attempts.last_attempt<now()-interval '30 seconds';
 get diagnostics touched=row_count;
 return touched>0;
end $$;
revoke all on function public.reserve_checkout(uuid) from public,anon,authenticated;
grant execute on function public.reserve_checkout(uuid) to service_role;
create function public.apply_subscription_event(p_event_id text,p_type text,p_created bigint,p_user uuid,p_plan uuid,p_subscription text,p_customer text,p_status text,p_period_end timestamptz)
returns boolean language plpgsql security invoker set search_path='' as $$
declare touched integer;
begin
 insert into public.billing_events(event_id,type,event_created) values(p_event_id,p_type,p_created) on conflict do nothing;
 get diagnostics touched=row_count;
 if touched=0 then return false; end if;
 insert into public.subscriptions(user_id,plan_id,provider_subscription_id,provider_customer_id,status,current_period_end,last_event_created)
 values(p_user,p_plan,p_subscription,p_customer,p_status,p_period_end,p_created)
 on conflict(provider_subscription_id) do update set plan_id=excluded.plan_id,status=excluded.status,current_period_end=excluded.current_period_end,last_event_created=excluded.last_event_created,updated_at=now()
 where excluded.last_event_created>=public.subscriptions.last_event_created;
 return true;
end $$;
revoke all on function public.apply_subscription_event(text,text,bigint,uuid,uuid,text,text,text,timestamptz) from public,anon,authenticated;
grant execute on function public.apply_subscription_event(text,text,bigint,uuid,uuid,text,text,text,timestamptz) to service_role;
create function base_private.has_membership() returns boolean language sql stable security definer set search_path='' as $$
 select (select auth.uid()) is not null and exists(select 1 from public.subscriptions where user_id=(select auth.uid()) and status in ('active','trialing') and current_period_end>now());
$$;
revoke all on function base_private.has_membership() from public,anon;
grant execute on function base_private.has_membership() to authenticated;

create table public.courses (
 id uuid primary key default gen_random_uuid(), slug text not null unique check(slug~'^[a-z0-9]+(-[a-z0-9]+)*$'),
 title text not null check(char_length(title) between 3 and 200), description text not null default '',
 teacher_id uuid references auth.users(id) on delete restrict, access_level text not null default 'public' check(access_level in ('public','premium')),
 published boolean not null default false, created_at timestamptz not null default now()
);
create index courses_teacher_idx on public.courses(teacher_id);
create table public.course_modules (
 id uuid primary key default gen_random_uuid(), course_id uuid not null references public.courses(id) on delete cascade,
 title text not null, position integer not null check(position>0), unique(course_id,position)
);
create table public.lessons (
 id uuid primary key default gen_random_uuid(), module_id uuid not null references public.course_modules(id) on delete cascade,
 title text not null, body text not null default '' check(char_length(body)<=50000), video_url text,
 free_preview boolean not null default false, position integer not null check(position>0), unique(module_id,position)
);
create table public.lesson_progress (
 user_id uuid not null references auth.users(id) on delete cascade, lesson_id uuid not null references public.lessons(id) on delete cascade,
 completed boolean not null default false, seconds integer not null default 0 check(seconds>=0), updated_at timestamptz not null default now(),
 primary key(user_id,lesson_id)
);
create index progress_lesson_idx on public.lesson_progress(lesson_id);
create table public.library_items (
 id uuid primary key default gen_random_uuid(), title text not null, description text not null default '', author text not null,
 publisher text not null default '', publication_year integer, license text not null, distribution_rights text not null,
 storage_path text not null unique, access_level text not null default 'premium' check(access_level in ('public','premium')),
 allow_download boolean not null default false, published boolean not null default false
);
create table public.reading_progress (
 user_id uuid not null references auth.users(id) on delete cascade, item_id uuid not null references public.library_items(id) on delete cascade,
 page integer not null default 1 check(page>0), bookmark text not null default '' check(char_length(bookmark)<=2000),
 primary key(user_id,item_id)
);
create index reading_item_idx on public.reading_progress(item_id);
alter table public.plans enable row level security;
alter table public.subscriptions enable row level security;
alter table public.billing_events enable row level security;
alter table public.checkout_attempts enable row level security;
alter table public.courses enable row level security;
alter table public.course_modules enable row level security;
alter table public.lessons enable row level security;
alter table public.lesson_progress enable row level security;
alter table public.library_items enable row level security;
alter table public.reading_progress enable row level security;
revoke all on public.plans,public.subscriptions,public.billing_events,public.checkout_attempts,public.courses,public.course_modules,public.lessons,public.lesson_progress,public.library_items,public.reading_progress from anon,authenticated;
grant all on public.plans,public.subscriptions,public.billing_events,public.checkout_attempts to service_role;
grant select on public.plans,public.courses,public.course_modules,public.lessons,public.library_items to anon,authenticated;
grant select on public.subscriptions to authenticated;
grant insert,update,delete on public.plans,public.courses,public.course_modules,public.lessons,public.library_items to authenticated;
grant select,insert,update,delete on public.lesson_progress,public.reading_progress to authenticated;
create policy plans_public on public.plans for select to anon,authenticated using(active);
create policy plans_admin on public.plans for all to authenticated using((select base_private.has_role(array['admin','superadmin']))) with check((select base_private.has_role(array['admin','superadmin'])));
create policy subscription_owner on public.subscriptions for select to authenticated using(user_id=(select auth.uid()));
create policy courses_public on public.courses for select to anon,authenticated using(published);
create policy courses_staff on public.courses for all to authenticated using((select base_private.has_role(array['admin','superadmin','editor'])) or (teacher_id=(select auth.uid()) and (select base_private.has_role(array['teacher'])))) with check((select base_private.has_role(array['admin','superadmin','editor'])) or (teacher_id=(select auth.uid()) and (select base_private.has_role(array['teacher']))));
create policy modules_read on public.course_modules for select to anon,authenticated using(exists(select 1 from public.courses c where c.id=course_id));
create policy modules_write on public.course_modules for all to authenticated using(exists(select 1 from public.courses c where c.id=course_id and ((select base_private.has_role(array['admin','superadmin','editor'])) or (c.teacher_id=(select auth.uid()) and (select base_private.has_role(array['teacher'])))))) with check(exists(select 1 from public.courses c where c.id=course_id and ((select base_private.has_role(array['admin','superadmin','editor'])) or (c.teacher_id=(select auth.uid()) and (select base_private.has_role(array['teacher']))))));
create policy lessons_public on public.lessons for select to anon,authenticated using(exists(select 1 from public.course_modules m join public.courses c on c.id=m.course_id where m.id=module_id and c.published and (c.access_level='public' or free_preview)));
create policy lessons_member on public.lessons for select to authenticated using((select base_private.has_membership()) and exists(select 1 from public.course_modules m join public.courses c on c.id=m.course_id where m.id=module_id and c.published));
create policy lessons_staff on public.lessons for all to authenticated using(exists(select 1 from public.course_modules m join public.courses c on c.id=m.course_id where m.id=module_id and ((select base_private.has_role(array['admin','superadmin','editor'])) or (c.teacher_id=(select auth.uid()) and (select base_private.has_role(array['teacher'])))))) with check(exists(select 1 from public.course_modules m join public.courses c on c.id=m.course_id where m.id=module_id and ((select base_private.has_role(array['admin','superadmin','editor'])) or (c.teacher_id=(select auth.uid()) and (select base_private.has_role(array['teacher']))))));
create policy progress_owner on public.lesson_progress for all to authenticated using(user_id=(select auth.uid())) with check(user_id=(select auth.uid()) and exists(select 1 from public.lessons l where l.id=lesson_id));
create policy library_public on public.library_items for select to anon,authenticated using(published);
create policy library_admin on public.library_items for all to authenticated using((select base_private.has_role(array['admin','superadmin','editor']))) with check((select base_private.has_role(array['admin','superadmin','editor'])));
create policy reading_owner on public.reading_progress for all to authenticated using(user_id=(select auth.uid())) with check(user_id=(select auth.uid()));
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values
 ('base-library','base-library',false,20971520,array['application/pdf']),
 ('base-media','base-media',true,10485760,array['image/jpeg','image/png','image/webp']) on conflict(id) do nothing;
create policy base_media_read on storage.objects for select to anon,authenticated using(bucket_id='base-media');
create policy base_assets_staff on storage.objects for all to authenticated using(bucket_id in ('base-library','base-media') and (select base_private.has_role(array['admin','superadmin','editor']))) with check(bucket_id in ('base-library','base-media') and (select base_private.has_role(array['admin','superadmin','editor'])));
create policy base_library_free on storage.objects for select to anon,authenticated using(bucket_id='base-library' and exists(select 1 from public.library_items l where l.storage_path=name and l.published and l.access_level='public'));
create policy base_library_member on storage.objects for select to authenticated using(bucket_id='base-library' and (select base_private.has_membership()) and exists(select 1 from public.library_items l where l.storage_path=name and l.published));
