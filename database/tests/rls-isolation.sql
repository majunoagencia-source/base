begin;
insert into auth.users(id,email) values('00000000-0000-4000-a000-000000000001','base-test-a@example.invalid'),('00000000-0000-4000-a000-000000000002','base-test-b@example.invalid');
insert into public.user_roles values('00000000-0000-4000-a000-000000000001','columnist');
insert into public.articles(slug,title,section,author_id,author_name,body) values('rls-test-draft','Teste de rascunho','historia','00000000-0000-4000-a000-000000000001','Teste','[{"type":"p","text":"Teste de isolamento"}]');
insert into public.collections(owner_id,name) values('00000000-0000-4000-a000-000000000001','Privada');
set local role anon;
do $$ begin
 if (select count(*) from public.articles where slug='rls-test-draft')<>0 then raise exception 'Anon viu rascunho'; end if;
end $$;
reset role;
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-a000-000000000002","role":"authenticated"}',true);
do $$ begin
 if (select count(*) from public.articles where slug='rls-test-draft')<>0 then raise exception 'B viu rascunho de A'; end if;
 if (select count(*) from public.collections where name='Privada')<>0 then raise exception 'B viu coleção de A'; end if;
 begin
 insert into public.user_roles values('00000000-0000-4000-a000-000000000002','admin');
 raise exception 'Autopromoção permitida';
 exception when insufficient_privilege then null;
 end;
 begin
 insert into public.favorites(user_id,kind,slug,title) values('00000000-0000-4000-a000-000000000001','artigo','teste','Teste');
 raise exception 'B escreveu favorito de A';
 exception when insufficient_privilege then null;
 end;
end $$;
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-a000-000000000001","role":"authenticated"}',true);
do $$ begin
 if (select count(*) from public.articles where slug='rls-test-draft')<>1 then raise exception 'Autor não leu rascunho'; end if;
 begin
 update public.articles set status='published',published_at=now() where slug='rls-test-draft';
 raise exception 'Autor publicou sem editor';
 exception when insufficient_privilege then null;
 end;
end $$;
reset role;
insert into public.user_roles values('00000000-0000-4000-a000-000000000002','editor');
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-a000-000000000002","role":"authenticated"}',true);
select public.save_editorial_article(null,jsonb_build_object(
 'slug','rls-rpc-published','title','Publicação RPC','dek','Teste','section','historia',
 'kicker','Teste','author_name','Teste','status','published','access_level','public',
 'body',jsonb_build_array(jsonb_build_object('type','p','text','Conteúdo público')),
 'tags','[]'::jsonb,'cover_key','capa','reading_minutes',3,'seo_title','','seo_description','',
 'published_at',now()::text),'NOTA PRIVADA');
do $$ begin
 if not exists(select 1 from public.article_reviews where note='NOTA PRIVADA') then raise exception 'Nota não foi salva'; end if;
 if exists(select 1 from public.articles where editorial_note<>'') then raise exception 'Nota privada em linha pública'; end if;
end $$;
reset role;
set local role anon;
do $$ begin
 if (select count(*) from public.articles where slug='rls-rpc-published')<>1 then raise exception 'Publicado não visível'; end if;
 begin
 perform 1 from public.article_reviews;
 raise exception 'Anon leu notas privadas';
 exception when insufficient_privilege then null;
 end;
end $$;
reset role;
rollback;
select 'RLS checks passed; all fixtures rolled back' as result;
