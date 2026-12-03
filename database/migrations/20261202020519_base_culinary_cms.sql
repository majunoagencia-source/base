
create function base_private.culinary_texts(v jsonb,lo integer,hi integer,max_chars integer) returns boolean
language sql immutable security invoker set search_path='' as $$
 select case when jsonb_typeof(v)='array' then jsonb_array_length(v) between lo and hi and not exists(select 1 from jsonb_array_elements(v) e where jsonb_typeof(e)<>'string' or char_length(trim(e#>>'{}')) not between 1 and max_chars) else false end;
$$;
revoke all on function base_private.culinary_texts(jsonb,integer,integer,integer) from public,anon;
grant execute on function base_private.culinary_texts(jsonb,integer,integer,integer) to authenticated,service_role;
create function base_private.valid_culinary(k text,p jsonb) returns boolean
language plpgsql immutable security invoker set search_path='' as $$
declare i jsonb; key text; begin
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
revoke all on function base_private.valid_culinary(text,jsonb) from public,anon;
grant execute on function base_private.valid_culinary(text,jsonb) to authenticated,service_role;
create table public.culinary_entries (
 id uuid primary key default gen_random_uuid(),kind text not null check(kind in ('recipe','term')),
 slug text not null check(slug~'^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug)<=160),title text not null check(char_length(trim(title)) between 3 and 240),
 owner_id uuid not null references auth.users(id) on delete restrict,
 status text not null default 'draft' check(status in ('draft','review','published','changes_requested')),
 published_at timestamptz,cover_key text not null default 'paoDeQueijo' check(cover_key in ('capa','feijao','ingredientes','paoDeQueijo','faca','mesa')),
 seo_title text not null default '' check(char_length(seo_title)<=240),seo_description text not null default '' check(char_length(seo_description)<=500),
 payload jsonb not null check(base_private.valid_culinary(kind,payload)),revision integer not null default 1,
 created_at timestamptz not null default now(),updated_at timestamptz not null default now(),
 unique(kind,slug),check(status<>'published' or published_at is not null)
);
create index culinary_publication_idx on public.culinary_entries(kind,status,published_at);
create index culinary_owner_idx on public.culinary_entries(owner_id);
alter table public.culinary_entries enable row level security;
revoke all on public.culinary_entries from public,anon,authenticated;
grant select on public.culinary_entries to anon,authenticated;
grant insert,update on public.culinary_entries to authenticated;
grant all on public.culinary_entries to service_role;
create policy culinary_public on public.culinary_entries for select to anon,authenticated using(status='published' and published_at<=now());
create policy culinary_staff on public.culinary_entries for all to authenticated using((select base_private.has_role(array['admin','superadmin','editor']))) with check((select base_private.has_role(array['admin','superadmin','editor'])));
create policy culinary_author_read on public.culinary_entries for select to authenticated using(owner_id=(select auth.uid()) and (select base_private.has_role(array['chef','columnist','teacher'])));
create policy culinary_author_insert on public.culinary_entries for insert to authenticated with check(owner_id=(select auth.uid()) and status in ('draft','review') and (select base_private.has_role(array['chef','columnist','teacher'])));
create policy culinary_author_update on public.culinary_entries for update to authenticated using(owner_id=(select auth.uid()) and status in ('draft','review','changes_requested') and (select base_private.has_role(array['chef','columnist','teacher']))) with check(owner_id=(select auth.uid()) and status in ('draft','review') and (select base_private.has_role(array['chef','columnist','teacher'])));
create function base_private.culinary_identity() returns trigger language plpgsql security invoker set search_path='' as $$
begin
 if new.owner_id<>old.owner_id or new.kind<>old.kind or new.slug<>old.slug then raise exception 'Owner, kind and slug are immutable'; end if;
 new.revision=old.revision+1; return new;
end; $$;
revoke all on function base_private.culinary_identity() from public,anon,authenticated;
create trigger culinary_identity before update on public.culinary_entries for each row execute function base_private.culinary_identity();
create trigger culinary_audit before insert or update on public.culinary_entries for each row execute function base_private.article_audit();
