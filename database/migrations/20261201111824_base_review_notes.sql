-- Review notes must never be columns containing private data on public article rows.
alter table public.articles add constraint articles_no_private_note check(editorial_note='');
create table public.article_reviews (
 article_id uuid primary key references public.articles(id) on delete cascade,
 note text not null default '' check(char_length(note)<=2000),
 updated_at timestamptz not null default now()
);
alter table public.article_reviews enable row level security;
revoke all on public.article_reviews from anon,authenticated;
grant select,insert,update on public.article_reviews to authenticated;
create policy reviews_read on public.article_reviews for select to authenticated using(
 (select base_private.has_role(array['admin','superadmin','editor'])) or exists(
 select 1 from public.articles a where a.id=article_id and a.author_id=(select auth.uid())));
create policy reviews_create on public.article_reviews for insert to authenticated with check(
 (select base_private.has_role(array['admin','superadmin','editor'])));
create policy reviews_update on public.article_reviews for update to authenticated using(
 (select base_private.has_role(array['admin','superadmin','editor']))) with check(
 (select base_private.has_role(array['admin','superadmin','editor'])));
