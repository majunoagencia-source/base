create or replace function base_private.valid_culinary(k text,p jsonb) returns boolean
language plpgsql immutable security invoker set search_path='' as $$
declare i jsonb; key text; begin
 if k='term' and jsonb_typeof(p->'category') is distinct from 'string' then return false; end if;
 if k='recipe' then
  if jsonb_typeof(p->'difficulty') is distinct from 'string' then return false; end if;
  foreach key in array array['baseServings','prepMinutes','cookMinutes','restMinutes'] loop
   if jsonb_typeof(p->key) is distinct from 'number' then return false; end if;
  end loop;
  for i in select * from jsonb_array_elements(p->'ingredients') loop
   if jsonb_typeof(i->'unit') is distinct from 'string' or jsonb_typeof(i->'id') is distinct from 'string' then return false; end if;
   for key in select jsonb_object_keys(i) loop if key<>all(array['id','name','quantity','unit','group','note','scalable']) then return false; end if; end loop;
  end loop;
  for i in select * from jsonb_array_elements(p->'steps') loop
   if jsonb_typeof(i->'id') is distinct from 'string' then return false; end if;
   for key in select jsonb_object_keys(i) loop if key<>all(array['id','text']) then return false; end if; end loop;
  end loop;
 end if;

 if jsonb_typeof(p)<>'object' or octet_length(p::text)>200000 then return false; end if;
 if k='term' then
  if not (p ?& array['category','short','definition','etymology','related','references']) then return false; end if;
  for key in select jsonb_object_keys(p) loop if key<>all(array['category','short','definition','etymology','related','references']) then return false; end if; end loop;
  if p->>'category' not in ('Técnica','Ingrediente','Utensílio','Preparo','Ciência') or jsonb_typeof(p->'short')<>'string' or char_length(trim(p->>'short')) not between 1 and 1000 or jsonb_typeof(p->'etymology')<>'string' or char_length(p->>'etymology')>2000 then return false; end if;
  if not base_private.culinary_texts(p->'definition',1,40,5000) or not base_private.culinary_texts(p->'related',0,30,160) or not base_private.culinary_texts(p->'references',0,40,2000) then return false; end if;
  return not exists(select 1 from jsonb_array_elements_text(p->'related') s where s !~ '^[a-z0-9]+(-[a-z0-9]+)*$');
 elsif k='recipe' then
  if not (p ?& array['dek','author','origin','baseServings','prepMinutes','cookMinutes','restMinutes','difficulty','ingredients','steps','notes','allergens','equipment','references','tags']) then return false; end if;
  for key in select jsonb_object_keys(p) loop if key<>all(array['dek','author','origin','baseServings','prepMinutes','cookMinutes','restMinutes','difficulty','ingredients','steps','notes','allergens','equipment','references','tags']) then return false; end if; end loop;
  foreach key in array array['dek','author','origin'] loop
   if jsonb_typeof(p->key)<>'string' or char_length(trim(p->>key)) not between 1 and (case when key='dek' then 1000 else 120 end) then return false; end if;
  end loop;
  if p->>'baseServings' !~ '^[0-9]+$' or (p->>'baseServings')::integer not between 1 and 24 or p->>'difficulty' not in ('Fácil','Média','Avançada') then return false; end if;
  foreach key in array array['prepMinutes','cookMinutes','restMinutes'] loop if p->>key !~ '^[0-9]+$' or (p->>key)::integer not between 0 and 10080 then return false; end if; end loop;
  foreach key in array array['notes','allergens','equipment','references'] loop if not base_private.culinary_texts(p->key,0,40,2000) then return false; end if; end loop;
  if not base_private.culinary_texts(p->'tags',0,20,60) then return false; end if;
  if jsonb_typeof(p->'ingredients')<>'array' or jsonb_array_length(p->'ingredients') not between 1 and 100 or jsonb_typeof(p->'steps')<>'array' or jsonb_array_length(p->'steps') not between 1 and 100 then return false; end if;
  for i in select * from jsonb_array_elements(p->'ingredients') loop
   if not (i ?& array['id','name','quantity','unit','group','note','scalable']) or jsonb_typeof(i->'id')<>'string' or char_length(i->>'id') not between 1 and 80 or char_length(trim(i->>'name')) not between 1 and 200 or jsonb_typeof(i->'name')<>'string' or jsonb_typeof(i->'scalable')<>'boolean' or i->>'unit' not in ('g','kg','ml','l','un','colher de sopa','colher de chá','pitada') or jsonb_typeof(i->'group')<>'string' or char_length(i->>'group')>120 or jsonb_typeof(i->'note')<>'string' or char_length(i->>'note')>500 then return false; end if;
   if i->'quantity'<>'null'::jsonb and (jsonb_typeof(i->'quantity')<>'number' or (i->>'quantity')::numeric not between 0 and 1000000) then return false; end if;
  end loop;
  for i in select * from jsonb_array_elements(p->'steps') loop if jsonb_typeof(i->'text')<>'string' or char_length(trim(i->>'text')) not between 1 and 5000 or char_length(i->>'id') not between 1 and 80 then return false; end if; end loop;
  return (select count(distinct x->>'id')=count(*) from jsonb_array_elements(p->'ingredients') x) and (select count(distinct x->>'id')=count(*) from jsonb_array_elements(p->'steps') x);
 end if;
 return false;
 exception when others then return false;
end; $$;

alter table public.culinary_entries add constraint culinary_revision_positive check(revision>0);
