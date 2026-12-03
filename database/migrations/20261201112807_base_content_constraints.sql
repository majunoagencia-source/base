create function base_private.valid_article_body(value jsonb) returns boolean language sql immutable security invoker set search_path='' as $$
 select case when jsonb_typeof(value)<>'array' then false else
 jsonb_array_length(value) between 1 and 200 and not exists(
 select 1 from jsonb_array_elements(value) b where
 coalesce(jsonb_typeof(b),'null')<>'object' or coalesce(b->>'type','') not in ('p','h2','quote')
 or coalesce(jsonb_typeof(b->'text'),'null')<>'string'
 or char_length(coalesce(b->>'text',''))<1
 or char_length(b->>'text')>case b->>'type' when 'h2' then 240 when 'quote' then 2000 else 10000 end)
 end;
$$;
revoke all on function base_private.valid_article_body(jsonb) from public,anon;
grant execute on function base_private.valid_article_body(jsonb) to authenticated,service_role;
alter table public.articles add constraint articles_body_contract check(base_private.valid_article_body(body));
