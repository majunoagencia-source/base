
begin;
insert into auth.users(id,email) values('00000000-0000-4000-a000-000000000001','culinary-chef@example.invalid'),('00000000-0000-4000-a000-000000000002','culinary-other@example.invalid'),('00000000-0000-4000-a000-000000000003','culinary-editor@example.invalid'),('00000000-0000-4000-a000-000000000004','culinary-member@example.invalid');
insert into public.user_roles(user_id,role) values('00000000-0000-4000-a000-000000000001','chef'),('00000000-0000-4000-a000-000000000002','chef'),('00000000-0000-4000-a000-000000000003','editor');
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-a000-000000000001","role":"authenticated"}',true);
insert into public.culinary_entries(id,kind,slug,title,owner_id,payload) values('00000000-0000-4000-a000-000000000100','term','termo-teste','Termo teste','00000000-0000-4000-a000-000000000001','{"category":"Técnica","short":"Definição breve","definition":["Explicação detalhada"],"etymology":"","related":[],"references":[]}');
do $$ begin
 begin update public.culinary_entries set status='published',published_at=now() where slug='termo-teste'; raise exception 'Chef published own content'; exception when insufficient_privilege then null; end;
 if base_private.valid_culinary('term','{"category":null,"short":"Texto","definition":["Texto"],"etymology":"","related":[],"references":[]}') then raise exception 'Null category accepted'; end if;
end $$;
reset role;
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-a000-000000000002","role":"authenticated"}',true);
do $$ declare touched integer; begin
 if exists(select 1 from public.culinary_entries where slug='termo-teste') then raise exception 'Other author read draft'; end if;
 update public.culinary_entries set title='Outro autor' where slug='termo-teste'; get diagnostics touched=row_count; if touched<>0 then raise exception 'Other author changed draft'; end if;
end $$;
reset role;
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-a000-000000000003","role":"authenticated"}',true);
update public.culinary_entries set status='published',published_at=now()+interval '1 day' where slug='termo-teste' and revision=1;
do $$ declare touched integer; denied boolean:=false; begin
 update public.culinary_entries set title='Stale' where slug='termo-teste' and revision=1;get diagnostics touched=row_count;if touched<>0 then raise exception 'Stale write succeeded';end if;
 begin update public.culinary_entries set owner_id='00000000-0000-4000-a000-000000000003' where slug='termo-teste';exception when raise_exception then denied=true;end;
 if not denied then raise exception 'Owner changed';end if;
 begin update public.culinary_entries set payload=payload||'{"category":null}' where slug='termo-teste';raise exception 'Malformed payload stored';exception when check_violation then null;end;
end $$;
reset role;
set local role anon;
do $$ begin if exists(select 1 from public.culinary_entries where slug='termo-teste') then raise exception 'Future content leaked';end if;end $$;
reset role;
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-a000-000000000003","role":"authenticated"}',true);
update public.culinary_entries set published_at=now()-interval '1 minute' where slug='termo-teste';
reset role;
set local role anon;
do $$ begin if not exists(select 1 from public.culinary_entries where slug='termo-teste') then raise exception 'Published entry hidden';end if;end $$;
reset role;
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-a000-000000000004","role":"authenticated"}',true);
do $$ begin
 begin insert into public.culinary_entries(kind,slug,title,owner_id,payload) values('term','membro-teste','Membro teste','00000000-0000-4000-a000-000000000004','{"category":"Técnica","short":"Texto","definition":["Texto"],"etymology":"","related":[],"references":[]}');raise exception 'Member authored entry';exception when insufficient_privilege then null;end;
end $$;
reset role;
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-a000-000000000001","role":"authenticated"}',true);
do $$ declare touched integer;begin update public.culinary_entries set title='Sem revisão' where slug='termo-teste';get diagnostics touched=row_count;if touched<>0 then raise exception 'Author edited published entry';end if;end $$;
reset role;

do $$ declare payload jsonb:='{"dek":"Receita de teste","author":"Autora","origin":"Minas Gerais","baseServings":4,"prepMinutes":10,"cookMinutes":20,"restMinutes":5,"difficulty":"Fácil","ingredients":[{"id":"farinha","name":"Farinha","quantity":200,"unit":"g","group":"Massa","note":"","scalable":true},{"id":"sal","name":"Sal","quantity":null,"unit":"pitada","group":"Massa","note":"A gosto","scalable":false}],"steps":[{"id":"etapa-1","text":"Misture os ingredientes."}],"notes":[],"allergens":["Trigo"],"equipment":["Tigela"],"references":[],"tags":[]}'::jsonb; begin
 if not base_private.valid_culinary('recipe',payload) then raise exception 'Valid recipe denied';end if;
 if base_private.valid_culinary('recipe',jsonb_set(payload,'{ingredients,0,unit}','null')) then raise exception 'Null unit accepted';end if;
 if base_private.valid_culinary('recipe',jsonb_set(payload,'{baseServings}','"4"')) then raise exception 'Text servings accepted';end if;
 if base_private.valid_culinary('recipe',jsonb_set(payload,'{ingredients,0,quantity}','-1')) then raise exception 'Negative quantity accepted';end if;
 if base_private.valid_culinary('recipe',jsonb_set(payload,'{steps,0,text}','""')) then raise exception 'Empty step accepted';end if;
end $$;

rollback;
select 'Culinary CMS: draft isolation, no self-publication, editor approval, scheduling, immutable owner, malformed JSON denial, revisions and public reading passed; fixtures rolled back' as result;
