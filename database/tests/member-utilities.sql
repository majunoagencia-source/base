begin;
insert into auth.users(id,email) values('00000000-0000-4000-a000-000000000001','base-test-a@example.invalid'),('00000000-0000-4000-a000-000000000002','base-test-b@example.invalid');
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-a000-000000000001","role":"authenticated"}',true);
insert into public.shopping_lists(owner_id,name,items) values('00000000-0000-4000-a000-000000000001','Teste','[]');
insert into public.tool_results(owner_id,tool_slug,inputs,result) values('00000000-0000-4000-a000-000000000001','hydration','{"first":700,"second":1000}',70);
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-a000-000000000002","role":"authenticated"}',true);
do $$ begin
 if exists(select 1 from public.shopping_lists where name='Teste') then raise exception 'Lista de outro usuário visível'; end if;
 if exists(select 1 from public.tool_results where owner_id='00000000-0000-4000-a000-000000000001') then raise exception 'Cálculo de outro usuário visível'; end if;
 begin
 insert into public.tool_results(owner_id,tool_slug,inputs,result) values('00000000-0000-4000-a000-000000000001','hydration','{}',70);
 raise exception 'Escrita em nome de outro usuário permitida';
 exception when insufficient_privilege then null;
 end;
end $$;
reset role;
rollback;
select 'Private shopping lists and tool results isolation passed; fixtures rolled back' as result;
