begin;
insert into auth.users(id,email) values('a3000000-0000-4000-8000-000000000001','portal-admin@example.test');
insert into public.user_roles(user_id,role) values('a3000000-0000-4000-8000-000000000001','admin');
insert into public.portal_showcase(kind,slug,title,published) values('course','portal-private-test','Draft test',false);
set local role anon;
do $$ begin
 if(select count(*) from public.portal_showcase where slug='portal-private-test')<>0 then raise exception 'Draft leaked';end if;
 if(select count(*) from public.portal_showcase where kind='course')<6 then raise exception 'Published demos missing';end if;
 begin update public.portal_settings set tone='berry';raise exception 'Anonymous theme change';exception when insufficient_privilege then null;end;
end $$;
reset role;
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"a3000000-0000-4000-8000-000000000002","role":"authenticated"}',true);
do $$ begin
 if(select count(*) from public.portal_showcase where slug='portal-private-test')<>0 then raise exception 'Member read draft';end if;
 update public.portal_settings set tone='berry';if found then raise exception 'Member changed palette';end if;
 begin insert into public.portal_showcase(kind,slug,title) values('product','portal-forged','Not allowed');raise exception 'Member created product';exception when insufficient_privilege then null;end;
end $$;
select set_config('request.jwt.claims','{"sub":"a3000000-0000-4000-8000-000000000001","role":"authenticated"}',true);
do $$ begin
 if(select count(*) from public.portal_showcase where slug='portal-private-test')<>1 then raise exception 'Admin cannot manage draft';end if;
 update public.portal_showcase set title='Updated fixture',position=9 where slug='portal-private-test';if not found then raise exception 'Admin update failed';end if;
 update public.portal_settings set tone='berry';if not found then raise exception 'Admin theme failed';end if;
 begin update public.portal_showcase set href='javascript:alert(1)' where slug='portal-private-test';raise exception 'Unsafe href accepted';exception when check_violation then null;end;
end $$;
rollback;
