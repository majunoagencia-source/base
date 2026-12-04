-- Execute inside a transaction and roll back all fixtures.
insert into auth.users(id,email,email_confirmed_at) values
 ('a1000000-0000-4000-8000-000000000001','academy-admin@example.test',now()),
 ('a1000000-0000-4000-8000-000000000002','academy-teacher@example.test',now()),
 ('a1000000-0000-4000-8000-000000000003','academy-other@example.test',now()),
 ('a1000000-0000-4000-8000-000000000004','academy-student@example.test',now()),
 ('a1000000-0000-4000-8000-000000000005','academy-peer@example.test',now());
insert into public.user_roles(user_id,role) values ('a1000000-0000-4000-8000-000000000001','admin'),('a1000000-0000-4000-8000-000000000002','teacher'),('a1000000-0000-4000-8000-000000000003','teacher');
insert into public.courses(id,slug,title,teacher_id,published,access_level) values
 ('b1000000-0000-4000-8000-000000000001','academy-fixture-public','Curso de teste público','a1000000-0000-4000-8000-000000000002',true,'public'),
 ('b1000000-0000-4000-8000-000000000002','academy-fixture-premium','Curso de teste premium','a1000000-0000-4000-8000-000000000003',true,'premium');
insert into public.course_modules(id,course_id,title,position) values
 ('c1000000-0000-4000-8000-000000000001','b1000000-0000-4000-8000-000000000001','Módulo',1),
 ('c1000000-0000-4000-8000-000000000002','b1000000-0000-4000-8000-000000000002','Módulo',1);
insert into public.lessons(id,module_id,title,position,published) values
 ('d1000000-0000-4000-8000-000000000001','c1000000-0000-4000-8000-000000000001','Aula pública',1,true),
 ('d1000000-0000-4000-8000-000000000002','c1000000-0000-4000-8000-000000000001','Aula oculta',2,false),
 ('d1000000-0000-4000-8000-000000000003','c1000000-0000-4000-8000-000000000002','Aula premium',1,true);
insert into public.course_certificate_settings(course_id,enabled,hours) values('b1000000-0000-4000-8000-000000000001',true,4);
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"a1000000-0000-4000-8000-000000000002","role":"authenticated"}',true);
do $$ begin
 if not base_private.can_manage_course('b1000000-0000-4000-8000-000000000001') or base_private.can_manage_course('b1000000-0000-4000-8000-000000000002') then raise exception 'Teacher isolation failed'; end if;
 begin
 insert into public.course_assets(course_id,lesson_id,kind,name,storage_path,mime_type,size_bytes,rights_note) values('b1000000-0000-4000-8000-000000000002','d1000000-0000-4000-8000-000000000003','video','Blocked','b1000000-0000-4000-8000-000000000002/test.mp4','video/mp4',100,'Autorizado');
 raise exception 'Teacher crossed courses'; exception when insufficient_privilege then null; when raise_exception then if sqlerrm<>'Lesson and course mismatch' then raise; end if; end;
 begin perform public.manage_teacher('academy-peer@example.test',true); raise exception 'Teacher escalated another account'; exception when raise_exception then if sqlerrm='Teacher escalated another account' then raise; end if; end;
end $$;
insert into public.course_assets(course_id,lesson_id,kind,name,storage_path,mime_type,size_bytes,rights_note) values('b1000000-0000-4000-8000-000000000001','d1000000-0000-4000-8000-000000000001','video','Video','b1000000-0000-4000-8000-000000000001/test.mp4','video/mp4',100,'Autoria própria');
select set_config('request.jwt.claims','{"sub":"a1000000-0000-4000-8000-000000000004","role":"authenticated"}',true);
do $$ begin
 if (select count(*) from public.lessons where id in ('d1000000-0000-4000-8000-000000000002','d1000000-0000-4000-8000-000000000003'))<>0 then raise exception 'Private lesson leaked'; end if;
 if not base_private.can_read_classroom_asset('b1000000-0000-4000-8000-000000000001/test.mp4') then raise exception 'Accessible video denied'; end if;
 begin perform public.issue_course_certificate('b1000000-0000-4000-8000-000000000001','Estudante Teste',false); raise exception 'Incomplete course certified'; exception when raise_exception then if sqlerrm='Incomplete course certified' then raise; end if; end;
 begin perform public.manage_teacher('academy-peer@example.test',true); raise exception 'Member granted role'; exception when raise_exception then if sqlerrm='Member granted role' then raise; end if; end;
end $$;
select public.save_lesson_progress('d1000000-0000-4000-8000-000000000001',42,true);
select public.issue_course_certificate('b1000000-0000-4000-8000-000000000001','Estudante Teste',false);
do $$ declare cert uuid; begin
 select id into cert from public.course_certificates where user_id=auth.uid();
 if cert is null or (public.verify_course_certificate(cert)->>'student_name') is not null then raise exception 'Certificate privacy failed'; end if;
 if public.issue_course_certificate('b1000000-0000-4000-8000-000000000001','Different Name',true)<>cert then raise exception 'Idempotency failed'; end if;
 if (select student_name from public.course_certificates where id=cert)<>'Estudante Teste' then raise exception 'Certificate changed'; end if;
 begin insert into public.course_certificates(user_id,course_id,student_name,course_title,hours,issuer,signer,template_text,theme) values(auth.uid(),'b1000000-0000-4000-8000-000000000002','Forgery','Forgery',100,'Forgery','','Forgery','forest'); raise exception 'Direct certificate write allowed'; exception when insufficient_privilege then null; end;
end $$;
insert into public.lesson_comments(id,lesson_id,user_id,body) values('e1000000-0000-4000-8000-000000000001','d1000000-0000-4000-8000-000000000001',auth.uid(),'Minha dúvida de teste');
select set_config('request.jwt.claims','{"sub":"a1000000-0000-4000-8000-000000000005","role":"authenticated"}',true);
do $$ begin if exists(select 1 from public.lesson_comments where id='e1000000-0000-4000-8000-000000000001') then raise exception 'Pending comment leaked'; end if; end $$;
select set_config('request.jwt.claims','{"sub":"a1000000-0000-4000-8000-000000000002","role":"authenticated"}',true);
update public.lesson_comments set status='approved' where id='e1000000-0000-4000-8000-000000000001';
update public.course_certificate_settings set hours=10 where course_id='b1000000-0000-4000-8000-000000000001';
do $$ declare cert uuid; begin
 select id into cert from public.course_certificates where course_id='b1000000-0000-4000-8000-000000000001';
 if (select hours from public.course_certificates where id=cert)<>4 then raise exception 'Snapshot mutated'; end if;
 perform public.revoke_course_certificate(cert);
 if not (public.verify_course_certificate(cert)->>'revoked')::boolean then raise exception 'Revocation failed'; end if;
end $$;
select set_config('request.jwt.claims','{"sub":"a1000000-0000-4000-8000-000000000005","role":"authenticated"}',true);
do $$ begin if not exists(select 1 from public.lesson_comments where id='e1000000-0000-4000-8000-000000000001') then raise exception 'Approved comment unavailable'; end if; end $$;
reset role;
set local role anon;
select set_config('request.jwt.claims','{}',true);
do $$ begin if (select count(*) from public.lessons where id='d1000000-0000-4000-8000-000000000002')<>0 then raise exception 'Draft leaked anonymously'; end if; end $$;
reset role;
select 'academy security tests passed' as result;
