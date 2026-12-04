-- Academia BASE: private lesson media, moderated discussion and verifiable certificates.
alter table public.lessons add column published boolean not null default true;
alter table public.lesson_progress add constraint lesson_position_limit check(seconds between 0 and 86400);
create table public.course_assets (
 id uuid primary key default gen_random_uuid(), course_id uuid not null references public.courses(id) on delete cascade,
 lesson_id uuid references public.lessons(id) on delete cascade,
 kind text not null check(kind in ('video','material','certificate_background')),
 name text not null check(char_length(name) between 1 and 180),
 storage_path text not null unique, mime_type text not null, size_bytes integer not null check(size_bytes between 1 and 52428800),
 rights_note text not null check(char_length(rights_note) between 3 and 1000), created_at timestamptz not null default now(),
 check(storage_path like course_id::text || '/%' and storage_path !~ '(^|/)\.\.(/|$)'),
 check((kind='video' and lesson_id is not null and mime_type in ('video/mp4','video/webm')) or
       (kind='material' and lesson_id is not null and mime_type='application/pdf' and size_bytes<=20971520) or
       (kind='certificate_background' and lesson_id is null and mime_type in ('image/jpeg','image/png') and size_bytes<=2097152))
);
create index course_assets_course_idx on public.course_assets(course_id);
create index course_assets_lesson_idx on public.course_assets(lesson_id,kind,created_at desc);
create table public.lesson_comments (
 id uuid primary key default gen_random_uuid(), lesson_id uuid not null references public.lessons(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade,
 body text not null check(char_length(btrim(body)) between 3 and 4000),
 status text not null default 'pending' check(status in ('pending','approved','hidden')),
 created_at timestamptz not null default now()
);
create index lesson_comments_feed_idx on public.lesson_comments(lesson_id,status,created_at);
create index lesson_comments_author_idx on public.lesson_comments(user_id,created_at);
create table public.course_certificate_settings (
 course_id uuid primary key references public.courses(id) on delete cascade,
 enabled boolean not null default false,
 hours numeric(7,2) not null default 1 check(hours>0 and hours<=1000),
 issuer text not null default 'BASE — Portal Gastronômico' check(char_length(btrim(issuer)) between 3 and 180),
 signer text not null default '' check(char_length(signer)<=180),
 template_text text not null default 'Certificamos que {nome} concluiu o curso livre {curso}, com carga horária de {horas} horas.' check(char_length(template_text) between 20 and 2000),
 theme text not null default 'forest' check(theme in ('forest','classic')),
 background_asset_id uuid references public.course_assets(id) on delete set null
);
create table public.course_certificates (
 id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
 course_id uuid not null references public.courses(id) on delete restrict,
 student_name text not null check(char_length(btrim(student_name)) between 3 and 140 and student_name !~ '[[:cntrl:]]'),
 share_name boolean not null default false,
 course_title text not null, hours numeric(7,2) not null, issuer text not null, signer text not null,
 template_text text not null, theme text not null, background_path text,
 issued_at timestamptz not null default now(), revoked_at timestamptz,
 unique(user_id,course_id)
);
create index course_certificates_course_idx on public.course_certificates(course_id);
alter table public.course_assets enable row level security;
alter table public.lesson_comments enable row level security;
alter table public.course_certificate_settings enable row level security;
alter table public.course_certificates enable row level security;
revoke all on public.course_assets,public.lesson_comments,public.course_certificate_settings,public.course_certificates from anon,authenticated;
grant select,insert,update,delete on public.course_assets,public.lesson_comments,public.course_certificate_settings to authenticated;
grant select on public.course_certificate_settings to anon;
grant select on public.course_certificates to authenticated;
grant all on public.course_assets,public.lesson_comments,public.course_certificate_settings,public.course_certificates to service_role;

create function base_private.can_manage_course(p_course uuid) returns boolean language sql stable security definer set search_path='' as $$
 select auth.uid() is not null and exists(select 1 from public.courses c where c.id=p_course and
 (base_private.has_role(array['admin','superadmin','editor']) or (c.teacher_id=auth.uid() and base_private.has_role(array['teacher']))));
$$;
create function base_private.can_view_lesson(p_lesson uuid) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.lessons l join public.course_modules m on m.id=l.module_id join public.courses c on c.id=m.course_id
 where l.id=p_lesson and (base_private.can_manage_course(c.id) or (l.published and c.published and
 (c.access_level='public' or l.free_preview or base_private.has_membership()))));
$$;
create function base_private.can_manage_lesson(p_lesson uuid) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.lessons l join public.course_modules m on m.id=l.module_id where l.id=p_lesson and base_private.can_manage_course(m.course_id));
$$;
create function base_private.classroom_path_course(p_path text) returns uuid language sql immutable set search_path='' as $$
 select case when split_part(p_path,'/',1) ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then split_part(p_path,'/',1)::uuid else null end;
$$;
create function base_private.can_read_classroom_asset(p_path text) returns boolean language sql stable security definer set search_path='' as $$
 select auth.uid() is not null and exists(select 1 from public.course_assets a where a.storage_path=p_path and
 (base_private.can_manage_course(a.course_id) or (a.lesson_id is not null and base_private.can_view_lesson(a.lesson_id)) or
 (a.kind='certificate_background' and exists(select 1 from public.course_certificates c where c.course_id=a.course_id and c.user_id=auth.uid()))));
$$;
revoke all on function base_private.can_manage_course(uuid),base_private.can_view_lesson(uuid),base_private.can_manage_lesson(uuid),base_private.classroom_path_course(text),base_private.can_read_classroom_asset(text) from public,anon,authenticated;
grant execute on function base_private.can_view_lesson(uuid) to anon,authenticated;
grant execute on function base_private.can_manage_course(uuid),base_private.can_manage_lesson(uuid),base_private.classroom_path_course(text),base_private.can_read_classroom_asset(text) to authenticated;
drop policy lessons_public on public.lessons;
drop policy lessons_member on public.lessons;
create policy lessons_visible on public.lessons for select to anon,authenticated using(base_private.can_view_lesson(id));
create policy classroom_assets_read on public.course_assets for select to authenticated using(base_private.can_manage_course(course_id) or (lesson_id is not null and base_private.can_view_lesson(lesson_id)) or (kind='certificate_background' and exists(select 1 from public.course_certificates c where c.course_id=course_assets.course_id and c.user_id=auth.uid())));
create policy classroom_assets_write on public.course_assets for all to authenticated using(base_private.can_manage_course(course_id)) with check(base_private.can_manage_course(course_id));
create policy lesson_comments_read on public.lesson_comments for select to authenticated using(base_private.can_manage_lesson(lesson_id) or (base_private.can_view_lesson(lesson_id) and (status='approved' or user_id=auth.uid())));
create policy lesson_comments_insert on public.lesson_comments for insert to authenticated with check(user_id=auth.uid() and base_private.can_view_lesson(lesson_id) and (status='pending' or (status='approved' and base_private.can_manage_lesson(lesson_id))));
create policy lesson_comments_moderate on public.lesson_comments for update to authenticated using(base_private.can_manage_lesson(lesson_id)) with check(base_private.can_manage_lesson(lesson_id));
create policy lesson_comments_delete on public.lesson_comments for delete to authenticated using(user_id=auth.uid() or base_private.can_manage_lesson(lesson_id));
create policy certificate_settings_read on public.course_certificate_settings for select to anon,authenticated using(exists(select 1 from public.courses c where c.id=course_id));
create policy certificate_settings_write on public.course_certificate_settings for all to authenticated using(base_private.can_manage_course(course_id)) with check(base_private.can_manage_course(course_id));
create policy certificates_private_read on public.course_certificates for select to authenticated using(user_id=auth.uid() or base_private.can_manage_course(course_id));

create function base_private.academy_guard() returns trigger language plpgsql security invoker set search_path='' as $$
begin
 if tg_table_name='course_assets' then
 if new.lesson_id is not null and not exists(select 1 from public.lessons l join public.course_modules m on m.id=l.module_id where l.id=new.lesson_id and m.course_id=new.course_id) then raise exception 'Lesson and course mismatch'; end if;
 end if;
 if tg_table_name='course_certificate_settings' then
 if new.background_asset_id is not null and not exists(select 1 from public.course_assets a where a.id=new.background_asset_id and a.course_id=new.course_id and a.kind='certificate_background') then raise exception 'Invalid certificate background'; end if;
 end if;
 if tg_table_name='lesson_comments' and tg_op='UPDATE' then
 if new.user_id<>old.user_id or new.lesson_id<>old.lesson_id or new.created_at<>old.created_at then raise exception 'Comment identity is immutable'; end if;
 end if;
 return new;
end $$;
revoke all on function base_private.academy_guard() from public,anon,authenticated;
create trigger academy_asset_guard before insert or update on public.course_assets for each row execute function base_private.academy_guard();
create trigger academy_template_guard before insert or update on public.course_certificate_settings for each row execute function base_private.academy_guard();
create trigger academy_comment_guard before update on public.lesson_comments for each row execute function base_private.academy_guard();
create function base_private.comment_throttle() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null or new.user_id<>auth.uid() then raise exception 'Authentication required'; end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(auth.uid()::text,12));
 if (select count(*) from public.lesson_comments where user_id=auth.uid() and created_at>now()-interval '1 minute')>=5 then raise exception 'Comment rate limit reached'; end if;
 return new;
end $$;
revoke all on function base_private.comment_throttle() from public,anon,authenticated;
create trigger academy_comment_throttle before insert on public.lesson_comments for each row execute function base_private.comment_throttle();
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('base-classroom','base-classroom',false,52428800,array['video/mp4','video/webm','application/pdf','image/jpeg','image/png']);
create policy classroom_storage_read on storage.objects for select to authenticated using(bucket_id='base-classroom' and (base_private.can_read_classroom_asset(name) or base_private.can_manage_course(base_private.classroom_path_course(name))));
create policy classroom_storage_insert on storage.objects for insert to authenticated with check(bucket_id='base-classroom' and base_private.can_manage_course(base_private.classroom_path_course(name)));
create policy classroom_storage_update on storage.objects for update to authenticated using(bucket_id='base-classroom' and base_private.can_manage_course(base_private.classroom_path_course(name))) with check(bucket_id='base-classroom' and base_private.can_manage_course(base_private.classroom_path_course(name)));
create policy classroom_storage_delete on storage.objects for delete to authenticated using(bucket_id='base-classroom' and base_private.can_manage_course(base_private.classroom_path_course(name)));

create function public.save_lesson_progress(p_lesson uuid,p_seconds integer,p_completed boolean default null) returns void language plpgsql security invoker set search_path='' as $$
begin
 if auth.uid() is null or not exists(select 1 from public.lessons where id=p_lesson) or p_seconds not between 0 and 86400 then raise exception 'Lesson unavailable'; end if;
 insert into public.lesson_progress(user_id,lesson_id,seconds,completed) values(auth.uid(),p_lesson,p_seconds,coalesce(p_completed,false))
 on conflict(user_id,lesson_id) do update set seconds=excluded.seconds,completed=coalesce(p_completed,public.lesson_progress.completed),updated_at=now();
end $$;
revoke all on function public.save_lesson_progress(uuid,integer,boolean) from public,anon;
grant execute on function public.save_lesson_progress(uuid,integer,boolean) to authenticated;

create function base_private.issue_course_certificate(p_course uuid,p_name text,p_share_name boolean) returns uuid language plpgsql security definer set search_path='' as $$
declare c public.courses%rowtype; cfg public.course_certificate_settings%rowtype; result uuid; bg text;
begin
 if auth.uid() is null or length(btrim(p_name)) not between 3 and 140 or p_name ~ '[[:cntrl:]]' then raise exception 'Invalid student name'; end if;
 select id into result from public.course_certificates where user_id=auth.uid() and course_id=p_course;
 if found then return result; end if;
 select * into c from public.courses where id=p_course and published;
 if not found or (c.access_level='premium' and not base_private.has_membership() and not base_private.can_manage_course(c.id)) then raise exception 'Course unavailable'; end if;
 select * into cfg from public.course_certificate_settings where course_id=p_course and enabled;
 if not found then raise exception 'Certificates not enabled'; end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(auth.uid()::text||p_course::text,13));
 if not exists(select 1 from public.lessons l join public.course_modules m on m.id=l.module_id where m.course_id=p_course and l.published) or exists(
 select 1 from public.lessons l join public.course_modules m on m.id=l.module_id where m.course_id=p_course and l.published and not exists(select 1 from public.lesson_progress p where p.lesson_id=l.id and p.user_id=auth.uid() and p.completed)) then raise exception 'Complete all published lessons first'; end if;
 select storage_path into bg from public.course_assets where id=cfg.background_asset_id and course_id=p_course and kind='certificate_background';
 insert into public.course_certificates(user_id,course_id,student_name,share_name,course_title,hours,issuer,signer,template_text,theme,background_path)
 values(auth.uid(),p_course,btrim(p_name),coalesce(p_share_name,false),c.title,cfg.hours,cfg.issuer,cfg.signer,cfg.template_text,cfg.theme,bg)
 on conflict(user_id,course_id) do nothing returning id into result;
 if result is null then select id into result from public.course_certificates where user_id=auth.uid() and course_id=p_course; end if;
 insert into public.audit_logs(actor_id,entity_id,operation) values(auth.uid(),result,'ISSUE_COURSE_CERTIFICATE');
 return result;
end $$;
create function public.issue_course_certificate(p_course uuid,p_name text,p_share_name boolean default false) returns uuid language sql security invoker set search_path='' as $$ select base_private.issue_course_certificate(p_course,p_name,p_share_name); $$;
create function base_private.verify_course_certificate(p_id uuid) returns jsonb language sql stable security definer set search_path='' as $$
 select jsonb_build_object('id',id,'course_title',course_title,'student_name',case when share_name then student_name else null end,'issuer',issuer,'hours',hours,'issued_at',issued_at,'revoked',revoked_at is not null) from public.course_certificates where id=p_id;
$$;
create function public.verify_course_certificate(p_id uuid) returns jsonb language sql stable security invoker set search_path='' as $$ select base_private.verify_course_certificate(p_id); $$;
create function base_private.revoke_course_certificate(p_id uuid) returns void language plpgsql security definer set search_path='' as $$
declare target public.course_certificates%rowtype;
begin
 select * into target from public.course_certificates where id=p_id;
 if not found or not base_private.can_manage_course(target.course_id) then raise exception 'Not authorized'; end if;
 update public.course_certificates set revoked_at=coalesce(revoked_at,now()) where id=p_id;
 insert into public.audit_logs(actor_id,entity_id,operation) values(auth.uid(),p_id,'REVOKE_COURSE_CERTIFICATE');
end $$;
create function public.revoke_course_certificate(p_id uuid) returns void language sql security invoker set search_path='' as $$ select base_private.revoke_course_certificate(p_id); $$;
revoke all on function base_private.issue_course_certificate(uuid,text,boolean),base_private.verify_course_certificate(uuid),base_private.revoke_course_certificate(uuid) from public,anon,authenticated;
revoke all on function public.issue_course_certificate(uuid,text,boolean),public.verify_course_certificate(uuid),public.revoke_course_certificate(uuid) from public,anon,authenticated;
grant execute on function base_private.issue_course_certificate(uuid,text,boolean),base_private.revoke_course_certificate(uuid),public.issue_course_certificate(uuid,text,boolean),public.revoke_course_certificate(uuid) to authenticated;
grant execute on function base_private.verify_course_certificate(uuid),public.verify_course_certificate(uuid) to anon,authenticated;

create function base_private.manage_teacher(p_email text,p_enabled boolean) returns uuid language plpgsql security definer set search_path='' as $$
declare target uuid;
begin
 if not base_private.has_role(array['admin','superadmin']) then raise exception 'Administrator required'; end if;
 select id into target from auth.users where lower(email)=lower(btrim(p_email)) and email_confirmed_at is not null;
 if not found then raise exception 'A confirmed BASE account is required'; end if;
 if p_enabled then insert into public.user_roles(user_id,role) values(target,'teacher') on conflict do nothing;
 else delete from public.user_roles where user_id=target and role='teacher'; end if;
 insert into public.audit_logs(actor_id,entity_id,operation) values(auth.uid(),target,case when p_enabled then 'GRANT_TEACHER' else 'REVOKE_TEACHER' end);
 return target;
end $$;
create function public.manage_teacher(p_email text,p_enabled boolean) returns uuid language sql security invoker set search_path='' as $$ select base_private.manage_teacher(p_email,p_enabled); $$;
create function base_private.list_teachers() returns table(id uuid,email text) language plpgsql stable security definer set search_path='' as $$
begin
 if not base_private.has_role(array['admin','superadmin']) then raise exception 'Administrator required'; end if;
 return query select u.id,u.email::text from auth.users u where exists(select 1 from public.user_roles r where r.user_id=u.id and r.role='teacher') order by u.email;
end $$;
create function public.list_teachers() returns table(id uuid,email text) language sql stable security invoker set search_path='' as $$ select * from base_private.list_teachers(); $$;
revoke all on function base_private.manage_teacher(text,boolean),base_private.list_teachers(),public.manage_teacher(text,boolean),public.list_teachers() from public,anon,authenticated;
grant execute on function base_private.manage_teacher(text,boolean),base_private.list_teachers(),public.manage_teacher(text,boolean),public.list_teachers() to authenticated;
