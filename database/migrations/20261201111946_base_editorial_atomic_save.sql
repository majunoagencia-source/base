create function public.save_editorial_article(p_id uuid, p_payload jsonb, p_note text default null)
returns public.articles language plpgsql security invoker set search_path='' as $$
declare result public.articles;
begin
 if auth.uid() is null then raise insufficient_privilege; end if;
 if p_id is null then
 insert into public.articles(slug,title,dek,section,kicker,author_id,author_name,status,access_level,body,tags,cover_key,reading_minutes,seo_title,seo_description,published_at)
 values(p_payload->>'slug',p_payload->>'title',p_payload->>'dek',p_payload->>'section',p_payload->>'kicker',auth.uid(),p_payload->>'author_name',p_payload->>'status',p_payload->>'access_level',p_payload->'body',array(select jsonb_array_elements_text(p_payload->'tags')),p_payload->>'cover_key',(p_payload->>'reading_minutes')::integer,p_payload->>'seo_title',p_payload->>'seo_description',(p_payload->>'published_at')::timestamptz)
 returning * into result;
 else
 update public.articles set slug=p_payload->>'slug',title=p_payload->>'title',dek=p_payload->>'dek',section=p_payload->>'section',kicker=p_payload->>'kicker',author_name=p_payload->>'author_name',status=p_payload->>'status',access_level=p_payload->>'access_level',body=p_payload->'body',tags=array(select jsonb_array_elements_text(p_payload->'tags')),cover_key=p_payload->>'cover_key',reading_minutes=(p_payload->>'reading_minutes')::integer,seo_title=p_payload->>'seo_title',seo_description=p_payload->>'seo_description',published_at=(p_payload->>'published_at')::timestamptz where id=p_id returning * into result;
 if not found then raise insufficient_privilege; end if;
 end if;
 if p_note is not null then
 insert into public.article_reviews(article_id,note,updated_at) values(result.id,p_note,now())
 on conflict(article_id) do update set note=excluded.note,updated_at=excluded.updated_at;
 end if;
 return result;
end $$;
revoke all on function public.save_editorial_article(uuid,jsonb,text) from public,anon;
grant execute on function public.save_editorial_article(uuid,jsonb,text) to authenticated;
