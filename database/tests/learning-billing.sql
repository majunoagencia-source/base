begin;
insert into auth.users(id,email) values('00000000-0000-4000-a000-000000000001','base-test-a@example.invalid'),('00000000-0000-4000-a000-000000000002','base-test-b@example.invalid');
insert into public.plans(id,name,interval) values('00000000-0000-4000-a000-000000000010','Plano de teste','month');
insert into public.courses(id,slug,title,access_level,published) values('00000000-0000-4000-a000-000000000020','rls-curso','Curso de teste','premium',true);
insert into public.course_modules(id,course_id,title,position) values('00000000-0000-4000-a000-000000000030','00000000-0000-4000-a000-000000000020','Módulo',1);
insert into public.lessons(id,module_id,title,body,position) values('00000000-0000-4000-a000-000000000040','00000000-0000-4000-a000-000000000030','Restrita','Texto restrito',1);
insert into public.library_items(title,author,license,distribution_rights,storage_path,access_level,published) values('PDF teste','BASE','Própria','Teste transacional','rls-test.pdf','premium',true);
insert into storage.objects(bucket_id,name) values('base-library','rls-test.pdf');
set local role anon;
do $$ begin
 if exists(select 1 from public.lessons where id='00000000-0000-4000-a000-000000000040') then raise exception 'Aula premium pública'; end if;
 if exists(select 1 from storage.objects where name='rls-test.pdf') then raise exception 'Arquivo premium público'; end if;
end $$;
reset role;
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-a000-000000000001","role":"authenticated"}',true);
do $$ begin
 if exists(select 1 from public.lessons where id='00000000-0000-4000-a000-000000000040') then raise exception 'Membro gratuito leu aula premium'; end if;
 begin
 perform public.apply_subscription_event('evt_test','test',1,'00000000-0000-4000-a000-000000000001','00000000-0000-4000-a000-000000000010','sub_test','cus_test','active',now()+interval '1 day');
 raise exception 'Membro concedeu premium';
 exception when insufficient_privilege then null;
 end;
end $$;
reset role;
set local role service_role;
do $$ begin
 if not public.reserve_checkout('00000000-0000-4000-a000-000000000001') then raise exception 'Reserva inicial negada'; end if;
 if public.reserve_checkout('00000000-0000-4000-a000-000000000001') then raise exception 'Rate limit falhou'; end if;
 if not public.apply_subscription_event('evt_test','test',1,'00000000-0000-4000-a000-000000000001','00000000-0000-4000-a000-000000000010','sub_test','cus_test','active',now()+interval '1 day') then raise exception 'Evento inicial negado'; end if;
 if public.apply_subscription_event('evt_test','test',1,'00000000-0000-4000-a000-000000000001','00000000-0000-4000-a000-000000000010','sub_test','cus_test','active',now()+interval '1 day') then raise exception 'Evento duplicado aplicado'; end if;
end $$;
reset role;
set local role authenticated;
do $$ begin
 if not exists(select 1 from public.lessons where id='00000000-0000-4000-a000-000000000040') then raise exception 'Assinante não leu aula'; end if;
 if not exists(select 1 from storage.objects where name='rls-test.pdf') then raise exception 'Assinante não leu arquivo'; end if;
end $$;
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-a000-000000000002","role":"authenticated"}',true);
do $$ begin
 if exists(select 1 from public.lessons where id='00000000-0000-4000-a000-000000000040') then raise exception 'B herdou assinatura de A'; end if;
end $$;
reset role;
rollback;
select 'Premium lessons/storage, no self-grant, checkout throttling and webhook idempotency passed; fixtures rolled back' as result;
