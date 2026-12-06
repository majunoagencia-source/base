> Atualização 03/12/2026: por decisão explícita do titular, o repositório principal
> passou a ser **majunoagencia-source/base**, branch **main**, publicado em
> https://basegastronomia.com.br. As referências abaixo a blank-canvas-project-32
> documentam a origem/histórico dos módulos importados, não o destino dos próximos commits.
> Não criar outro projeto nem reaplicar migrations já presentes no Supabase.

# Dados — estrutura atual e planejamento

Projeto externo ftrooxptrpdrqkrbzels, São Paulo, PostgreSQL 17.
Estado atual: 24 tabelas públicas com RLS e dez migrations aplicadas.
Os domínios da tabela abaixo incluem entidades futuras; não são todos implementados.

| Domínio       | Entidades planejadas e relações                                                                                                                                             |
| ------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Identidade    | profiles.id → auth.users.id; roles; user_roles(user_id,role_id)                                                                                                             |
| Editorial     | categories(parent_id); tags; articles(author_id,status,published_at,access_level,seo); article_authors; article_tags                                                        |
| Receitas      | recipes(base_yield); ingredients; recipe_ingredients(recipe_id,quantity,unit,scaling_rule,group_name); recipe_steps(recipe_id,position)                                     |
| Conhecimento  | dictionary_terms; term_relations; ingredient_profiles; regions; states; regional_contents; experiments                                                                      |
| Profissionais | professional_profiles(user_id,verified_at); interviews; author_permissions                                                                                                  |
| Membros       | favorites; collections(owner_id); collection_items; shopping_lists; shopping_items                                                                                          |
| Ensino        | courses; modules(course_id); lessons(module_id,video_provider,video_asset_id); lesson_progress(user_id,lesson_id); quizzes; certificates(verification_code)                 |
| Acervo        | library_items(storage_path,author,license,distribution_rights,access_level); reading_progress; bookmarks                                                                    |
| Comércio      | products(affiliate_url,disclosure); affiliate_clicks; plans; plan_features; subscriptions; payment_events(provider_event_id UNIQUE)                                         |
| Operação      | comments(status); newsletter_subscriptions(consent_at,confirmed_at); notifications; media_assets(license,author); homepage_slots(position,content_id); settings; audit_logs |

UUIDs, timestamptz, slugs únicos, FKs com exclusão explícita, dinheiro em centavos,
quantidades numeric, unidades normalizadas. Índices de FKs/status/publicação,
slugs e relações usuário/conteúdo únicas. Documento editorial estruturado e validado.

## Regras obrigatórias antes de habilitar dados

RLS em todo schema exposto e GRANT separado. Anon lê apenas conteúdo publicado,
público e na data. Membros editam só dados próprios permitidos. user_roles,
subscriptions, payment_events e audit_logs sem escrita pública. Premium/roles
nunca em user_metadata autoeditável. UPDATE exige SELECT, USING e WITH CHECK.
Editor/professor somente em recursos autorizados; grants administrativos pelo servidor.
Buckets públicos só para mídia revisada; acervo premium privado e URLs assinadas
emitidas após autorização. Não salvar URLs temporárias como identificador permanente.

## Migrations e próxima implementação

Preservar regra do AGENTS para banco gerenciado via Lovable. O agente atingiu limite
de créditos antes de gerar schema. Este arquivo é um desenho, não SQL executado.
Gerar migrations pelo fluxo autorizado, versionar/revisar e aplicar no Supabase
externo. Testar anon, usuário A, usuário B, editor e admin. Rodar advisors e conferir
schema aplicado contra arquivos antes de declarar fundação de banco concluída.

## Estado real da etapa 0.2 — 01/12/2026

As seções de proposta acima representam o planejamento inicial. Agora estão aplicadas
quatro migrations no Supabase externo, versionadas em database/migrations, com
versões alinhadas ao histórico real: fundação, notas privadas, RPC atômica e contrato
de blocos. Não há Lovable Cloud nem alteração em supabase/migrations gerenciado.

Tabelas reais: profiles, user_roles, articles, article_reviews, homepage_slots,
favorites, collections, collection_items e audit_logs. Todas com RLS/grants mínimos.
Notas de revisão estão separadas das linhas públicas. editorial_note legado é vazio
por constraint. save_editorial_article usa SECURITY INVOKER e salva artigo/nota em
uma transação. Helpers de papéis/auditoria em base_private, search_path fixo.

Testes em database/tests/rls-isolation.sql executados com rollback: anon, usuário A/B,
autoria, autopromoção bloqueada, publicação por editor e notas privadas. Sem fixtures
residuais. Advisors de segurança não apontaram avisos na consulta desta etapa.

Nenhum primeiro administrador foi autoatribuído. Após existir uma conta real, um
operador autorizado usa o UUID correto em public.user_roles para atribuir superadmin.
Não usar e-mail para autorização nem conceder papel ao primeiro cadastro público.
Antes de novo deploy conferir migrations remotas; não reexecutar nem resetar banco.

Etapa 0.3: shopping_lists e tool_results criadas com RLS de proprietário, índices
e limites de payload. Teste database/tests/member-utilities.sql passou com rollback.
Total atual: onze tabelas. Histórico remoto contém cinco migrations.

## Etapa 0.4 — Ensino, acervo e billing

Migration base_learning_billing aplicada: plans, subscriptions, billing_events,
checkout_attempts, courses, course_modules, lessons, lesson_progress, library_items
e reading_progress. Total confirmado: 21 tabelas públicas, 21 com RLS; seis migrations.
Buckets: base-library privado (PDF até 20 MB) e base-media público (imagens até 10 MB).
Premium validado pela assinatura no banco, não por metadata editável.

RPCs reserve_checkout e apply_subscription_event são exclusivas de service_role;
não podem ser chamadas por membro/anon. Testes learning-billing.sql passaram com
rollback: acesso premium, storage, isolamento, throttle e evento duplicado.

## Integração Mercado Pago — atualização 0.5

Checkout pendente, validação de webhook, histórico de tentativas e cancelamento
implementados para teste restrito. Sem credenciais: checkout/webhook continuam 503;
/status informa configured=false. Não declarar integração fim a fim validada.
Tabelas privadas billing_intents e billing_payments (23 tabelas públicas com RLS),
migration 20261201132337; RPC apply_mp_event apenas service_role. Assinatura autorizada
sem pagamento aprovado não concede premium. Ver BILLING.md para configuração e limites.
Desenvolvimento por commits/push no GitHub; NÃO acionar send_message/IA da Lovable.


## Correções editoriais 0.6 — 01/12/2026

Migration 20261201192839: policy de leitura premium para assinatura vigente;
prévia article_preview retorna apenas metadados publicados e dentro da data.
Helper SECURITY DEFINER isolado em base_private, search_path vazio, execute explícito;
wrapper público SECURITY INVOKER. Anon não ganhou execute nos demais helpers privados.
Texto premium não entra no loader/HTML público. Reader usa sessão e RLS, descarta
respostas antigas após logout/troca de conta. Sem cookie SSR para dados premium.
Homepage/sections/busca não misturam artigos de apresentação com artigos reais.
Capa sem destaque usa a publicação mais recente; autora/autor do CMS é preservado.
Demonstrações mantidas como apresentação quando ainda não há publicações reais.
SQL testou preview sem corpo/notas, draft/agendamento, gratuito negado, premium ativo
autorizado e expirado negado, com rollback. Advisor de segurança sem avisos.


## CMS culinário 0.8 — 01/12/2026

/editor-culinario, acessível pelo painel editorial: cadastro, edição, revisão e
publicação/agendamento de receitas e verbetes. RLS: membros não escrevem; autores
editam rascunhos próprios; editores publicam e retiram do ar. Sem exclusão definitiva
pela interface. URL, tipo e proprietário ficam fixos; revision evita sobrescrita de
uma versão antiga na interface. Triggers registram autoria/operação em audit_logs.

Receitas: contexto, autor, origem, dificuldade, tempos (incluindo descanso), rendimento,
ingredientes com unidades/grupos, quantidade a gosto ou fixa, etapas ordenáveis,
equipamentos, alergênicos informados, notas, fontes, tags e SEO. Verbete: definição
resumida/aprofundada, categoria, etimologia, relações com publicados, fontes e SEO.
Não inferir ausência de alergênicos quando o autor não os informou.

Páginas SSR, Modo Cozinha, lista de compras, homepage, dicionário A–Z e busca usam
o catálogo publicado do Supabase. Exemplos continuam apenas quando um domínio não
tem publicações ou na indisponibilidade explicitamente indicada. Publicar um domínio
substitui seus exemplos no catálogo; não houve migração silenciosa de demos para reais.
Catálogo paginado em lotes de 200, limite de segurança 10 mil registros por consulta.

culinary_entries mantém cabeçalhos relacionais (autor/status/data/revisão) e documento
JSONB validado no banco para ingredientes/etapas e definições. Normalização adicional
para enciclopédia de ingredientes e relações avançadas é uma etapa futura. Migrations
20261202020519 e 20261202021154 aplicadas. 24 tabelas públicas com RLS.

Limites desta entrega: imagens escolhidas entre seis capas locais autorizadas, sem
upload editorial novo; receitas/termos públicos, sem assinatura premium nesses módulos;
sem galerias, vídeos por etapa, nutrição calculada, comentários/avaliações ou histórico
completo restaurável. SQL executado com fixtures e rollback, sem contas falsas mantidas.
A jornada operacional de cadastro/e-mail e a primeira conta administrativa continuam
pendentes. Testes de formulário usam contexto controlado; isso não valida uma sessão real.

## Consolidação 0.10

Repositório principal agora majunoagencia-source/base, domínio basegastronomia.com.br.
Migrations copiadas são histórico do mesmo Supabase já existente. Nenhuma migration,
política ou permissão foi aplicada novamente nesta consolidação. Ver ROADMAP.md.


## Academia interna — entrega 0.13 (03/12/2026)

Cursos e player ficam dentro da BASE, sem integração Hotmart. Implementados:
vídeo nativo com pausa, busca, velocidade e retomada; materiais privados por aula;
comentários moderados; progresso; estúdio de arquivos/modelos; certificados PDF
com verificação pública e nome reservado por padrão; professores limitados aos
próprios cursos; compartilhamento por composição manual no WhatsApp.

Leia ACADEMY.md para operação, limites e pendências. Duas migrations externas
versionadas e aplicadas: 20261203233039 e 20261204003439. São 28 tabelas públicas
com RLS; bucket base-classroom privado. Testes SQL transacionais cobriram isolamento,
acesso premium, conclusão, emissão idempotente, privacidade e revogação. Fixtures
foram revertidas; não foram publicados cursos, vídeos ou certificados fictícios.

A conclusão é declarada pelo aluno, não prova de presença ou avaliação. Certificados
são de curso livre; não representam diploma oficial. Edição/reemissão de certificado
já emitido ainda não existe; revogação disponível. API de pagamento permanece em
testes, pendente de credenciais e validação real. Auditoria Supabase ainda aponta
proteção contra senhas vazadas desativada e políticas permissivas duplicadas antigas;
não considerar auditoria integral limpa.


## Presença on-line — 0.14 (03/12/2026)

OnlineVisitors permanece montado na raiz e exibe um indicador público em todas as
páginas, inclusive gestão. Supabase Realtime Presence, canal público base-online-v1,
sem tabela nova ou histórico de visitas. Contagem de chaves de navegador, não abas.
Chave aleatória no localStorage com validade de 24 horas, sem ID de conta, e-mail,
localização ou caminho acessado no payload. Storage bloqueado: identidade da página,
podendo duplicar abas. Navegadores abertos por mais de 24h podem ter chave antiga
até recarregar. Fechamento/desconexão leva alguns segundos para refletir.

É uma estimativa de conexões: não prova de pessoas únicas, visitas totais, analytics
ou métrica antifraude. Presence público pode sofrer manipulação e inclui bots capazes
de executar JS. Tráfego consome limites Realtime do plano; em falha, mostra travessão.
Não publicar dados pessoais no canal. Nenhuma configuração de plano/custo alterada.
Teste real isolado confirmou três conexões agrupadas em dois navegadores e remoção
após saída; conexões de teste encerradas. Regressão cobre agrupamento, erros e cleanup.
Referência técnica: https://supabase.com/docs/guides/realtime/presence .


## SEO técnico — 0.15 (04/12/2026)

Canonical/og:url centralizados em seo.ts com origem fixa basegastronomia.com.br,
sem parâmetros de busca/fragmentos. Lista explícita de rotas públicas; conta, gestão,
busca, cozinha, compras, aulas, certificados, verificação e seções futuras recebem
noindex. Não substituir autenticação/RLS por robots. Sitemap dinâmico server-only
em /sitemap.xml, paginado, apenas metadados publicados visíveis ao anon; sem demos
locais, contas, PDFs privados ou premium editorial. Cursos premium só listam a página
pública do catálogo, nunca aulas. Datas lastmod apenas quando existem em articles.
Erro de consulta retorna 503/retry-after, não sitemap vazio de sucesso. Cache 5 minutos;
limite de 10 mil por catálogo exige particionamento antes de ultrapassar.

robots.txt anuncia o sitemap e permite leitura de noindex. Dados Recipe agora usam
origem do registro e imagem absoluta; não declarar todos os pratos brasileiros.
LAUNCH.md atualizado: Hostinger/GitHub e acesso do titular já estabelecidos.
SEO ainda exige conteúdos reais, revisão editorial, Search Console, canonical/redirect
www, desempenho e acompanhamento. Sitemap/SSR não garantem indexação ou posição.
Fontes: https://tanstack.com/start/latest/docs/framework/react/guide/seo e
https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap .

## Inventário 04/12/2026

Consulta agregada documentada em AUDIT.md: nenhum artigo/entrada culinária/curso/aula
ou arquivo de curso; nenhuma publicação na biblioteca ou plano ativo. Conteúdo local
não é registro do CMS. Esta auditoria não alterou schema, RLS, papéis ou dados.


## Mercado Pago — 0.17 (04/12/2026)

Por escolha explícita do titular, código preparado para produção e anual R$ 97.
Ambientes isolados em billing_intents, validação de vendedor/live_mode, e-mail
confirmado e preço do banco. Checkout tem chave de liberação independente; gestão
inclui Verificar conexão sem cobrança. Migration 20261204120910 aplicada, backend v7.
Plano anual real cadastrado inativo; sem tentativas, assinaturas ou pagamentos.

133 testes/24 arquivos, tipos, ESLint e build aprovados; Deno check aprovado.
Três suítes SQL (billing-production, learning-billing, mercado-pago) passaram com
rollback. Advisor aponta proteção contra senhas vazadas desativada.

Acesso a Secrets recuperado após recarregar o dashboard. Parâmetros de produção
salvos e verificados: /status test_mode=false, configured=false e
checkout_enabled=false. Faltam MP_ACCESS_TOKEN e MP_WEBHOOK_SECRET; campos privados
preparados para colagem manual pelo titular. Depois verificar recebedor na gestão
e validar fluxo real com o titular.
Não ativar comercialmente antes de revisar conteúdo/benefícios e cancelamento:
acesso atualmente acaba imediatamente ao cancelar. Reconciliação periódica,
reembolso automático, cupons e troca de plano pendentes. Detalhes em BILLING.md.


Migration 20261204120910: coluna billing_mode test/production, índice parcial único
(user_id,billing_mode), overload apply_mp_event com p_mode validado, SECURITY INVOKER,
search_path vazio e execução apenas service_role. Overload anterior preservado para
compatibilidade. São 13 migrations versionadas; 28 tabelas públicas com RLS.


## Cupons — 0.18 (04/12/2026)

Administração de cupons em /gestao, somente admin/superadmin: código, desconto
inteiro de 1 a 99%, plano, ambiente, validade, limite de reservas e restrição
opcional à própria conta. Checkout aplica cupom via /quote autenticado, exibe preço
original/final e exige nova aplicação após editar código. Desconto vale nas cobranças
e renovações da assinatura criada; vencimento/desativação não muda assinatura existente.

Migration 20261204161516 aplicada: billing_coupons com RLS e contagem protegida,
snapshot de cupom/preço em billing_intents. Reserva de uso e intenção na mesma
transação com lock da linha do cupom; limite inclui tentativas inconclusivas.
Não liberar usos automaticamente ao cancelar. Cliente não calcula preço nem escolhe
usuário/percentual. Cotação limita tentativas a cada 2s, sem bloquear checkout
imediato. RPCs de cotação/reserva somente service_role e SECURITY INVOKER.

Piso BASE de R$ 1 por cobrança; não é garantia de aceitação pelo provedor/meio.
98% sobre R$ 97 resulta em R$ 1,94. Validação financeira depende da compra feita
pelo titular e de webhook/pagamento canônico. Não fazer compra automaticamente.
BASE_BILLING_VALIDATION_USER_ID restringe novos checkouts em produção a uma conta
e exige cupom aplicado; BASE_BILLING_ENABLED continua sendo a chave geral.
Remover restrição somente ao preparar lançamento comercial.

SQL billing-coupons passou com rollback: cálculo, snapshot, conta/ambiente, validade,
limite de uso, preço alterado, mínimo, throttle separado e cliente sem poderes.
Deno check aprovado. Advisor ainda aponta proteção de senhas vazadas desativada.


## Curso demonstrativo na home — 04/12/2026

A pedido explícito do titular, cadastrado no CMS o curso público demonstrativo
Gastronomia funcional com chef Max Cerqueira, slug
gastronomia-funcional-chef-max-cerqueira. Descrição identifica apresentação, aulas
e materiais em preparação e ausência de certificado. Sem módulos, videoaulas,
progresso ou certificados fictícios. Registro editável em /gestao.

Home consulta courseCatalog por SSR e destaca até três cursos publicados, com
link real, descrição e imagem ilustrativa existente. Catálogo indisponível tem
aviso; sem cursos mantém temas planejados. Despublicar remove o destaque na próxima
consulta. Página /cursos/gastronomia-funcional-chef-max-cerqueira HTTP 200, título
e identificação demonstrativa confirmados. Schema, RLS e pagamentos não alterados.


## Compra e entrega — 04/12/2026

Diagnóstico real: tentativa de R$ 1,94 ficou creating, sem provider_subscription_id
ou checkout_url. Logs confirmaram /checkout 502 seguido por 429 após repetição.
Não atribuir o erro ao login nem afirmar ausência de assinatura no provedor sem
consulta canônica. Reserva e uso do cupom permanecem preservados.

Implementados: entrar/criar conta com retorno permitido apenas a /clube; painel
Minha assinatura no espaço do membro; back_url /clube?retorno=pagamento. Retorno
consulta subscriptions do dono por até 60s e só redireciona a /conta com status
active e período pago futuro. URL de retorno não concede premium. Cursos premium
publicados aparecem no espaço do assinante sem exigir progresso anterior. RLS
continua protegendo aulas/arquivos; apresentação demonstrativa atual é pública.

Gestão inclui Verificar tentativa de assinatura: apenas admin/superadmin, origem
exata, throttle 30s, busca completa limitada a 1000 assinaturas do vendedor. Exige
referência exata e valida termos canônicos antes de recuperar link existente; não
cria assinatura ou cobrança, não libera reserva se não encontrar, não decrementa
uso do cupom. Resultado vazio/parcial/ambíguo não autoriza nova compra automática.

Botão informa preparação e erros recebem foco para não parecerem sem efeito.
Para E2E da entrega, usar conta comum e conteúdo premium de demonstração: conta
administrativa e curso público não provam restrição de assinante. Nenhum pagamento
confirmado nesta etapa. Próximo: inspecionar tentativa no provedor pela gestão,
resolver causa comprovada e só então devolver o checkout ao titular.


## Conteúdo restrito para validar entrega — 04/12/2026

A apresentação Gastronomia funcional com chef Max Cerqueira agora possui um módulo
e uma aula textual explicitamente chamada Validação de acesso — aula demonstrativa.
Curso premium, aula publicada sem free_preview; descrição atualizada. Não há vídeo,
material ou certificado. É conteúdo temporário de validação, não curso completo.

Teste transacional no banco real usando essa aula: membro gratuito não leu; fixture
com período pago ativo leu. Usuário e assinatura de fixture integralmente revertidos.
Nenhuma chamada financeira no teste. Pagamento/webhook reais continuam pendentes.
Solicitado ao titular outro e-mail para testar como aluno sem poderes administrativos.


## Pix anual — 04/12/2026

Pagamento único por Pix para plano anual, sem renovação automática: preço/cupom
reservado no servidor, QR e copia e cola na BASE, histórico privado e consulta
canônica. CPF é transmitido ao Mercado Pago e não persistido pela BASE.

Migration externa 20261204203934 aplicada: pix_orders com RLS e acesso apenas
service_role; RPCs SECURITY INVOKER privadas. X-Idempotency-Key usa UUID do pedido;
retry preserva a mesma reserva. Aprovação concede um ano desde date_approved,
sem extensão por repetição; estorno parcial/total e contestação revogam acesso.
Webhook HMAC continua obrigatório e confere vendedor, ambiente, referência e valor.

Troca de checkout recorrente exige confirmação explícita e cancelamento canônico
de uma assinatura ainda pendente. Desconto transfere apenas de checkout cancelado
por esse fluxo, sem pagamento registrado e criado há menos de 24 horas. Não
consome outro uso nem libera o contador do cupom. Compras Pix abertas impedem
novo checkout recorrente. Nenhuma assinatura real foi cancelada automaticamente.

BASE_PIX_ENABLED=true habilita criação; BASE_BILLING_ENABLED e a restrição
BASE_BILLING_VALIDATION_USER_ID continuam valendo. Histórico/reconciliação
permanecem disponíveis com a criação fechada. Pedidos inconclusivos são preservados
para consulta; não zerar reservas ou criar outro pagamento manualmente. Pix vence
em 24h; resposta de criação perdida requer consulta e retry com a mesma chave.

Testes SQL com rollback passaram: transferência, idempotência, bloqueio de duplicata,
acesso somente após aprovação, replay, revogação e permissões privadas. Fixtures
removidas. Ainda falta validação financeira real pelo titular: trocar a tentativa
pendente, gerar e pagar o Pix, conferir webhook e entrega a aluno sem papel admin.
Não declarar pagamento aprovado ou operação comercial liberada sem essa evidência.


## Auditoria de cadastro e compra — 04/12/2026

Leia CHECKOUT-AUDIT.md e CHECKOUT.md antes de alterar pagamentos ou estimar prontidão.
Corrigidos feedback de cadastro, saudação, elegibilidade da conta, erros de cupom e
hierarquia de preço/layout. Compra antes da conta e Card Payment Brick preparados
com migration 20261204220051; criação direta e cartão permanecem fechados até SMTP,
Public Key e testes reais. Templates em português em auth/templates ainda não
publicados: painel Supabase exige SMTP próprio. Não declarar entrega financeira E2E.


## Estatísticas de visitas — 06/12/2026

Implementados histórico em Supabase e painel /gestao#estatisticas para admin e
superadmin: hoje/7/30 dias, sessões, navegadores estimados, visualizações, gráfico
diário, páginas/cursos e origens. Coleta pública opt-in; DNT/GPC, rotas privadas,
papéis profissionais e navegador administrativo excluídos. Sem nome/e-mail/query
ou IP bruto no evento. HMAC, limites, RLS, report SECURITY INVOKER e retenção de
90 dias com limpeza pg_cron diária. Migration 20261206114912 aplicada; Edge
base-analytics publicada. Contador de conexões atual separado do histórico.

Ler ANALYTICS.md para definição das métricas, privacidade, limites e operação.
Não inventar histórico anterior, não apresentar navegadores como pessoas únicas.
Janela mensal é últimos 30 dias. Relatórios falhos mostram travessão, não zero.
Não remover consentimento para aumentar artificialmente as contagens. Testes SQL
revertidos; conferência HTTP sem produzir visitas fictícias.


## Nova identidade e curadoria — 06/12/2026

Por solicitação do titular, nova direção coral/amarelo/pêssego/berinjela substitui
a predominância verde/creme na área pública. Home recomposta com Header/Footer
comuns, capa em slides pausáveis, seis cards de cursos demonstrativos, receitas,
revista, profissionais e seleção de afiliados. Seções internas têm capa fotográfica
e cards. /academia diferencia cursos publicados de catálogo ilustrativo.

Gestão em /gestao#home-e-vitrine: paleta da home, títulos, faixas, imagens, ordem,
publicação, cards, produtos e biografias. Migration 20261206120812 aplicada com
RLS/admin; demos separados do LMS. Rotas /selecao e /profissionais/:slug operantes.
Métricas e pagamentos existentes preservados. Ver VISUAL-AUDIT.md para evidências,
limites comerciais e pendências. Não apresentar avaliações, profissionais, ofertas
ou cursos demonstrativos como reais.
