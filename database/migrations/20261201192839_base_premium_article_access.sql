-- Public previews intentionally expose only an allowlist of published metadata.
-- The premium body and editorial notes never pass through this function.
create function base_private.published_article_preview(p_slug text)
returns jsonb language sql stable security definer set search_path='' as $$
 select jsonb_build_object(
  'slug',a.slug,'title',a.title,'dek',a.dek,'section',a.section,'kicker',a.kicker,
  'author_name',a.author_name,'cover_key',a.cover_key,'reading_minutes',a.reading_minutes,
  'seo_title',a.seo_title,'seo_description',a.seo_description,'tags',a.tags,
  'access_level',a.access_level
 ) from public.articles a
 where a.slug=p_slug and a.status='published' and a.published_at<=now();
$$;
revoke all on function base_private.published_article_preview(text) from public;
grant usage on schema base_private to anon;
grant execute on function base_private.published_article_preview(text) to anon,authenticated;
create function public.article_preview(p_slug text) returns jsonb
language sql stable security invoker set search_path='' as $$
 select base_private.published_article_preview(p_slug);
$$;
revoke all on function public.article_preview(text) from public;
grant execute on function public.article_preview(text) to anon,authenticated;
create policy article_premium_member on public.articles for select to authenticated
using(status='published' and access_level='premium' and published_at<=now()
 and (select base_private.has_membership()));
