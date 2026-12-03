
-- External Supabase BASE. Generated with CLI migration new; no Lovable Cloud resources.
create schema if not exists base_private;
revoke all on schema base_private from public, anon;
grant usage on schema base_private to authenticated;

create table public.profiles (
 id uuid primary key references auth.users(id) on delete cascade,
 display_name text not null check (char_length(display_name) between 1 and 120),
 bio text not null default '' check (char_length(bio)<=2000),
 created_at timestamptz not null default now()
);
create table public.user_roles (
 user_id uuid not null references auth.users(id) on delete cascade,
 role text not null check(role in ('superadmin','admin','editor','chef','columnist','teacher')),
 primary key(user_id,role)
);
create function base_private.has_role(allowed text[]) returns boolean language sql stable security definer
set search_path = '' as $$
 select (select auth.uid()) is not null and exists(
 select 1 from public.user_roles where user_id=(select auth.uid()) and role=any(allowed));
$$;
revoke all on function base_private.has_role(text[]) from public,anon;
grant execute on function base_private.has_role(text[]) to authenticated;

create table public.articles (
 id uuid primary key default gen_random_uuid(),
 slug text not null unique check(slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug)<=160),
 title text not null check(char_length(title) between 3 and 240),
 dek text not null default '' check(char_length(dek)<=1000),
 section text not null check(section in ('historia','tecnicas','ciencia','conversas-a-mesa','colunas')),
 kicker text not null default 'Revista' check(char_length(kicker)<=100),
 author_id uuid not null references auth.users(id) on delete restrict,
 author_name text not null check(char_length(author_name) between 1 and 120),
 status text not null default 'draft' check(status in ('draft','review','approved','published','changes_requested')),
 access_level text not null default 'public' check(access_level in ('public','premium')),
 body jsonb not null default '[]' check(jsonb_typeof(body)='array' and jsonb_array_length(body)<=200),
 tags text[] not null default '{}' check(cardinality(tags)<=20),
 cover_key text not null default 'capa' check(cover_key in ('capa','feijao','ingredientes','paoDeQueijo','faca','mesa')),
 reading_minutes integer not null default 5 check(reading_minutes between 1 and 180),
 seo_title text not null default '' check(char_length(seo_title)<=240),
 seo_description text not null default '' check(char_length(seo_description)<=500),
 editorial_note text not null default '' check(char_length(editorial_note)<=2000),
 published_at timestamptz,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 constraint publication_date check(status <> 'published' or published_at is not null)
);
create index articles_author_idx on public.articles(author_id);
create index articles_publication_idx on public.articles(status,published_at desc);
create index articles_section_idx on public.articles(section);
create table public.homepage_slots (
 id uuid primary key default gen_random_uuid(),
 article_id uuid not null references public.articles(id) on delete cascade,
 position integer not null check(position between 1 and 50),
 active boolean not null default true,
 unique(position), unique(article_id)
);
create index homepage_article_idx on public.homepage_slots(article_id);

create table public.favorites (
 user_id uuid not null references auth.users(id) on delete cascade,
 kind text not null check(kind in ('artigo','receita','termo')),
 slug text not null check(slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug)<=160),
 title text not null check(char_length(title) between 1 and 240),
 created_at timestamptz not null default now(),
 primary key(user_id,kind,slug)
);
create table public.collections (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null references auth.users(id) on delete cascade,
 name text not null check(char_length(name) between 1 and 100),
 created_at timestamptz not null default now()
);
create index collections_owner_idx on public.collections(owner_id);
create table public.collection_items (
 collection_id uuid not null references public.collections(id) on delete cascade,
 kind text not null check(kind in ('artigo','receita','termo')),
 slug text not null check(slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug)<=160),
 title text not null check(char_length(title) between 1 and 240),
 primary key(collection_id,kind,slug)
);
create table public.audit_logs (
 id bigint generated always as identity primary key,
 actor_id uuid references auth.users(id) on delete set null,
 entity_id uuid not null,
 operation text not null,
 created_at timestamptz not null default now()
);
create index audit_actor_idx on public.audit_logs(actor_id);
create function base_private.article_audit() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if tg_op <> 'DELETE' then
   new.updated_at=now();
   insert into public.audit_logs(actor_id,entity_id,operation) values(auth.uid(),new.id,tg_op);
   return new;
 end if;
 insert into public.audit_logs(actor_id,entity_id,operation) values(auth.uid(),old.id,tg_op);
 return old;
end $$;
revoke all on function base_private.article_audit() from public,anon,authenticated;
create trigger article_audit before insert or update or delete on public.articles
 for each row execute function base_private.article_audit();

alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;
alter table public.articles enable row level security;
alter table public.homepage_slots enable row level security;
alter table public.favorites enable row level security;
alter table public.collections enable row level security;
alter table public.collection_items enable row level security;
alter table public.audit_logs enable row level security;
revoke all on public.profiles,public.user_roles,public.articles,public.homepage_slots,public.favorites,public.collections,public.collection_items,public.audit_logs from anon,authenticated;
grant select,insert,update on public.profiles to authenticated;
grant select on public.user_roles to authenticated;
grant select on public.articles,public.homepage_slots to anon,authenticated;
grant insert,update,delete on public.articles,public.homepage_slots to authenticated;
grant select,insert,update,delete on public.favorites,public.collections,public.collection_items to authenticated;
grant select on public.audit_logs to authenticated;

create policy profile_select on public.profiles for select to authenticated using(id=(select auth.uid()));
create policy profile_insert on public.profiles for insert to authenticated with check(id=(select auth.uid()));
create policy profile_update on public.profiles for update to authenticated using(id=(select auth.uid())) with check(id=(select auth.uid()));
create policy own_roles on public.user_roles for select to authenticated using(user_id=(select auth.uid()));
create policy article_public on public.articles for select to anon,authenticated using(status='published' and access_level='public' and published_at<=now());
create policy article_staff_read on public.articles for select to authenticated using(
 (select base_private.has_role(array['admin','superadmin','editor'])) or
 (author_id=(select auth.uid()) and (select base_private.has_role(array['chef','columnist','teacher']))));
create policy article_create on public.articles for insert to authenticated with check(
 (select base_private.has_role(array['admin','superadmin','editor'])) or
 (author_id=(select auth.uid()) and status='draft' and (select base_private.has_role(array['chef','columnist','teacher']))));
create policy article_edit on public.articles for update to authenticated using(
 (select base_private.has_role(array['admin','superadmin','editor'])) or
 (author_id=(select auth.uid()) and status in ('draft','review','changes_requested') and (select base_private.has_role(array['chef','columnist','teacher']))))
 with check(
 (select base_private.has_role(array['admin','superadmin','editor'])) or
 (author_id=(select auth.uid()) and status in ('draft','review') and (select base_private.has_role(array['chef','columnist','teacher']))));
create policy article_delete on public.articles for delete to authenticated using((select base_private.has_role(array['admin','superadmin','editor'])));
create policy slots_read on public.homepage_slots for select to anon,authenticated using(active and exists(
 select 1 from public.articles a where a.id=article_id and a.status='published' and a.access_level='public' and a.published_at<=now()));
create policy slots_staff on public.homepage_slots for all to authenticated using((select base_private.has_role(array['admin','superadmin','editor']))) with check((select base_private.has_role(array['admin','superadmin','editor'])));
create policy favorites_owner on public.favorites for all to authenticated using(user_id=(select auth.uid())) with check(user_id=(select auth.uid()));
create policy collections_owner on public.collections for all to authenticated using(owner_id=(select auth.uid())) with check(owner_id=(select auth.uid()));
create policy collection_items_owner on public.collection_items for all to authenticated using(exists(
 select 1 from public.collections c where c.id=collection_id and c.owner_id=(select auth.uid()))) with check(exists(
 select 1 from public.collections c where c.id=collection_id and c.owner_id=(select auth.uid())));
create policy audit_staff on public.audit_logs for select to authenticated using((select base_private.has_role(array['admin','superadmin'])));
