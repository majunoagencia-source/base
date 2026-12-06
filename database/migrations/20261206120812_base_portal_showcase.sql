create table public.portal_settings (
 id boolean primary key default true check(id),tone text not null default 'paprika' check(tone in ('paprika','berry','sunshine')),
 headline text not null default 'Conhecimento que dá gosto.' check(length(headline) between 3 and 120),
 intro text not null default 'Receitas, boas histórias e novas descobertas. A gastronomia tem um mundo de possibilidades. Vem explorar.' check(length(intro)<=400),
 courses_title text not null default 'Seu próximo ingrediente é conhecimento.' check(length(courses_title) between 3 and 120),
 recipes_title text not null default 'Hoje tem o quê?' check(length(recipes_title) between 3 and 120),
 shop_title text not null default 'Bons utensílios. Grandes possibilidades.' check(length(shop_title) between 3 and 120),
 show_courses boolean not null default true,show_recipes boolean not null default true,show_shop boolean not null default true,show_professionals boolean not null default true,autoplay boolean not null default true
);
insert into public.portal_settings(id) values(true);
create table public.portal_showcase (
 id uuid primary key default gen_random_uuid(), kind text not null check(kind in ('slide','course','product','professional')),
 slug text not null unique check(slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(slug)<=140),
 title text not null check(length(title) between 3 and 180),subtitle text not null default '' check(length(subtitle)<=180),description text not null default '' check(length(description)<=4000),
 image text not null default '/base/course.jpg' check(length(image)<=1000 and (image ~ '^/base/[a-z-]+[.]jpg$' or image like 'https://ftrooxptrpdrqkrbzels.supabase.co/storage/v1/object/public/base-media/%')),
 href text not null default '' check(length(href)<=1500 and (href='' or href ~ '^/[a-zA-Z0-9/_-]*$' or href ~ '^https://(meli[.]la|([a-zA-Z0-9-]+[.])*mercadolivre[.]com[.]br)/')),
 position integer not null default 0 check(position between 0 and 999),published boolean not null default false,demonstration boolean not null default true,
 hours integer not null default 0 check(hours between 0 and 1000),price_cents integer not null default 0 check(price_cents between 0 and 100000000),location text not null default '' check(length(location)<=160),
 created_at timestamptz not null default now()
);
create index portal_showcase_display on public.portal_showcase(kind,position) where published;
alter table public.portal_settings enable row level security;
alter table public.portal_showcase enable row level security;
revoke all on public.portal_settings,public.portal_showcase from public,anon,authenticated;
grant select on public.portal_settings,public.portal_showcase to anon,authenticated;
grant insert,update,delete on public.portal_showcase to authenticated;
grant update on public.portal_settings to authenticated;
grant all on public.portal_settings,public.portal_showcase to service_role;
create policy portal_settings_read on public.portal_settings for select to anon,authenticated using(true);
create policy portal_settings_manage on public.portal_settings for update to authenticated using((select base_private.has_role(array['admin','superadmin']))) with check((select base_private.has_role(array['admin','superadmin'])));
create policy portal_showcase_public on public.portal_showcase for select to anon using(published);
create policy portal_showcase_read on public.portal_showcase for select to authenticated using(published or (select base_private.has_role(array['admin','superadmin'])));
create policy portal_showcase_insert on public.portal_showcase for insert to authenticated with check((select base_private.has_role(array['admin','superadmin'])));
create policy portal_showcase_update on public.portal_showcase for update to authenticated using((select base_private.has_role(array['admin','superadmin']))) with check((select base_private.has_role(array['admin','superadmin'])));
create policy portal_showcase_delete on public.portal_showcase for delete to authenticated using((select base_private.has_role(array['admin','superadmin'])));
insert into public.portal_showcase(kind,slug,title,subtitle,description,image,href,position,published,demonstration,hours,price_cents) values
('slide','capa-sabores','Menos receita pronta. Mais descobertas.','RECEITAS QUE ENSINAM','Do primeiro corte ao último tempero: entenda o que transforma ingredientes em uma grande experiência.','/base/escargots.jpg','/secao/receitas',0,true,true,0,0),
('slide','capa-ciencia','Tem ciência nessa delícia.','POR DENTRO DA COZINHA','Descubra o que acontece quando o fogo, o tempo e os ingredientes se encontram.','/base/crust.jpg','/secao/ciencia',1,true,true,0,0),
('slide','capa-conversas','Toda cozinha tem uma boa história.','CONVERSAS À MESA','Um espaço para conhecer trajetórias, memórias e as pessoas por trás dos sabores.','/base/chef.jpg','/secao/conversas-a-mesa',2,true,true,0,0),
('course','gastronomia-funcional','Gastronomia funcional','Chef Max Cerqueira','Um olhar para ingredientes, técnicas e escolhas na cozinha. Card de demonstração; programa e carga horária ainda não ofertados.','/base/course.jpg','',0,true,true,12,9700),
('course','panificacao-artesanal','Pão, tempo e fermentação','Academia BASE','Farinha, água e paciência: uma introdução ao universo dos pães. Curso ilustrativo para apresentação do catálogo.','/base/bread.jpg','',1,true,true,18,9700),
('course','cozinha-brasileira','Brasil de panela em panela','Academia BASE','Sabores e técnicas que atravessam regiões. Curso ilustrativo para apresentação do catálogo.','/base/feijoada.jpg','',2,true,true,16,9700),
('course','tecnicas-corte','Cortes que fazem a diferença','Academia BASE','Mise en place, precisão e organização. Curso ilustrativo para apresentação do catálogo.','/base/knife.jpg','',3,true,true,8,9700),
('course','confeitaria-base','Confeitaria sem mistério','Academia BASE','Massas, cremes e boas combinações. Curso ilustrativo para apresentação do catálogo.','/base/cake.jpg','',4,true,true,20,9700),
('course','massas-artesanais','Pasta feita à mão','Academia BASE','Descubra o gesto e a textura das massas frescas. Curso ilustrativo para apresentação do catálogo.','/base/pasta.jpg','',5,true,true,10,9700),
('product','panela-da-cozinha','Uma boa panela muda o preparo','Panelas e frigideiras','Espaço demonstrativo de curadoria. Cadastre marca, descrição e link de afiliado antes de disponibilizar compra.','/base/pan.jpg','',0,true,true,0,0),
('product','facas-de-cozinha','Precisão começa no corte','Facas e acessórios','Espaço demonstrativo. Nenhuma marca ou recomendação de compra foi avaliada nesta apresentação.','/base/knife.jpg','',1,true,true,0,0),
('product','utensilios-essenciais','Pequenos aliados da cozinha','Utensílios','Espaço demonstrativo para os produtos que você irá selecionar. Sem oferta de compra cadastrada.','/base/utensils.jpg','',2,true,true,0,0),
('professional','perfil-chef-demonstrativo','Quem faz a cozinha acontecer','Chef · perfil demonstrativo','Este é um perfil ilustrativo para apresentar o espaço dos profissionais. Fotografia ilustrativa; não representa pessoa verificada. Substitua pelo nome, foto autorizada, biografia e especialidades do profissional no painel.','/base/chef.jpg','',0,true,true,0,0),
('professional','perfil-cozinheiro-demonstrativo','Saberes que merecem ser compartilhados','Cozinheiro · perfil demonstrativo','Perfil ilustrativo para apresentação. Cadastre os profissionais reais, suas histórias, especialidades e cidade. Nenhuma formação, experiência ou vínculo profissional é afirmado neste exemplo.','/base/columnist.jpg','',1,true,true,0,0);
