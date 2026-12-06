> Atualização 03/12/2026: por decisão explícita do titular, o repositório principal
> passou a ser **majunoagencia-source/base**, branch **main**, publicado em
> https://basegastronomia.com.br. As referências abaixo a blank-canvas-project-32
> documentam a origem/histórico dos módulos importados, não o destino dos próximos commits.
> Não criar outro projeto nem reaplicar migrations já presentes no Supabase.

# Arquitetura

React 19, TypeScript, TanStack Start/Router, Tailwind 4 e Nitro/Cloudflare.
SSR público preservado: src/routes usa loaders por slug e notFound para ausentes.
Preservar HeadContent, Scripts, QueryClientProvider e Outlet; não criar src/pages.

src/components/site: layout compartilhado, marca, busca e homepage.
src/content: catálogo demonstrativo tipado de artigos, receitas, termos e imagens.
Não é CMS nem cache de banco. src/lib/search.ts normaliza acentos; scale.ts trata
porções limitadas e ingredientes sem escala. Assets de fotos são locais e compilados.
Fontes usam display=swap com fallbacks; fotos não aguardam scripts para aparecer.

Supabase externo será a fonte de verdade. Adicionar repositórios por domínio e
loaders que filtrem conteúdo publicado/autorizado. Dados premium nunca serão
enviados ao cliente público para apenas escondê-los com CSS. Auth SSR deve usar
cliente por requisição/cookies; o singleton de navegador rejeita execução SSR.

CMS futuro: documento estruturado sanitizado; draft → review → approved → published.
Homepage usa slots do banco para capa/ordem editorial; demais blocos ainda têm layout fixo.
Papéis profissionais independentes dos planos, autorização no servidor e RLS.
Pagamentos futuros: adaptador, teste, webhook autenticado, ID único e transações.
Vídeos futuros: provider/asset_id e reprodução autorizada. IA futura no servidor,
conteúdo publicado como fonte, cotas e orçamento. Nenhum desses recursos está ativo.

## Implementação 0.2

AuthProvider verifica usuário por getUser, escuta sessões e carrega papéis; o
contexto é separado de suas funções. Dados privados não entram em loaders SSR.
Account/MemberSpace persistem perfil, favoritos e coleções; banco valida JWT/RLS
a cada chamada. /admin restringe a UI por papel e o banco protege a escrita.

CMS usa blocos de texto/título/citação e fotos locais autorizadas; editor rico
completo e uploads ainda pendentes. RPC transacional salva artigo e nota de revisão
privada. Autor envia para revisão; editor aprova/publica/agendada por published_at.
Homepage, seções, artigo e busca usam publicações reais via cliente público no SSR,
sem sessão persistente. Premium é excluído. Falha do serviço é indicada explicitamente,
e a edição de apresentação local permanece acessível. SEO individual do CMS é usado.

KitchenMode persiste progresso e timers no navegador; prazo absoluto evita contagem
incorreta após suspensão. kitchen.ts agrupa compras sem converter massa em volume.
Calculadoras puras em calculators.ts, testadas com valores e limites físicos.

## Etapa 0.4

Catálogos públicos de cursos/acervo por SSR; aulas privadas consultadas após sessão
e autorizadas por RLS. /gestao gerencia curso/módulo/aula, upload com licença e plano.
Vídeo é link HTTPS autorizado; player especializado e certificados ainda pendentes.
Biblioteca usa bucket privado, signed URL 120s e registro manual de página/marcador.
Edge billing isolada em edge/base-billing, com imports npm fixos e secrets somente
no runtime. Handler testável separado do entrypoint Deno. Ver BILLING.md.
Ausência de configuração bloqueia operações com 503; webhooks usam HMAC e operações de usuário verificam JWT.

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


## Homepage editorial 0.7 — referência visual do usuário

Direção de arte baseada no vídeo Gravar_2026_12_01_22_14_30_775.mp4: fundo creme,
marca maior, capa fotográfica/verde-escuro e tipografia editorial. Imagem nova local
de alta resolução. Carrossel manual sem autoplay, filtros de matérias, pesquisa
e expansão de verbetes, âncoras reais e recursos com status explícito.
Dados reais/destaques do CMS preservados; sem preencher artigos reais com demonstrações.
Redução de movimento respeitada; fotos aparecem sem depender de scripts.
Procedência das imagens em ASSETS.md. Nenhuma alteração no banco ou pagamentos.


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

## Sessão e recuperação 0.9

AuthProvider captura PASSWORD_RECOVERY globalmente, associa o aviso ao usuário
verificado e fornece conclusão explícita após updateUser. O estado fica somente na
memória do provider; não persiste tokens ou marcadores adicionais. A geração das
consultas é invalidada no evento antes do refresh adiado; timers obsoletos não
revalidam uma sessão antiga. Não altera RLS nem autoriza papéis no cliente.

## Consolidação 0.10

O shell da homepage original permanece em src/routes/index.tsx e base-home.css.
As demais rotas usam Header/Footer editoriais compartilhados; /membros preserva
seu próprio shell. AuthProvider cobre todos. O módulo src/lib/supabase.ts é agora
fachada do cliente único src/lib/supabase/client.ts, evitando sessões concorrentes.
Módulos vieram de blank-canvas-project-32@a626e2e; destino é base, main. Dependências
foram preservadas no bun.lock do destino, incluindo supabase-js 2.119.0. Edge/Deno
mantém sua própria versão fixa. Publicações na capa são consultadas no loader SSR;
corpos premium continuam protegidos. A homepage alternativa importada não substitui
Index: permanece disponível no código como referência e para seus testes.

## Layout administrativo 0.11

AdminShell, em src/components/admin, envolve somente /admin, /editor-culinario e
/gestao no root. O AuthProvider permanece externo ao shell; a autorização continua
nos módulos e na RLS. Classes base-admin/admin-* isolam a interface da homepage.
Navegação por TanStack Link, sidebar móvel como disclosure sem modal ou foco preso,
fechamento por Escape com retorno ao botão. A busca/filtros operam sobre os registros
já carregados e autorizados; métricas não fazem consultas privilegiadas adicionais.
Harness visual temporário em work/admin-ui fica fora do repositório/deploy.

## Abertura editorial 0.12

Index carrega artigos e culinaryCatalog em paralelo. RecipeOpening deriva links e
fotos dos modelos reais; na ausência de receitas publicadas usa exemplos identificados
e links de âncora para o caderno legado. Capa por estado React, sem timer; scroll da
faixa é nativo com bordas calculadas no DOM e resize. Não introduzir demos no banco.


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

Complemento 0.15: www respondeu HTTP 200 sem redirecionamento na auditoria.
Servidor agora prevê 308 de GET/HEAD do alias conhecido para domínio principal,
preservando caminho/query. Outros hosts e métodos não são redirecionados; conferir
na hospedagem após push, pois proxies podem alterar o host visto pelo servidor.

## Navegação 0.16

Home passa a abrir módulos em rotas reais; âncoras ficam para acessibilidade e receitas
locais da edição inicial. Footer distingue módulos existentes de expansões futuras.
Busca mantém GET funcional sem JS e botão explícito. Lista de compras usa catálogo
atual também no efeito de montagem. Auditoria e evidências em AUDIT.md.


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


## Caminho visível do curso à compra — 04/12/2026

Auditoria confirmou /academia, alias /secao/academia e página do curso HTTP 200.
Faltava CTA de compra na página do curso e a retomada ficava abaixo do formulário
de cupom. Home agora destaca o primeiro curso publicado antes da capa de receitas;
página do curso inclui Assinar o Clube e acessar este curso, aulas e Meu espaço.
Menu compartilhado ganhou Clube / Assinatura no desktop e mobile.

Clube prioriza intenção pending com preço do snapshot e botão Continuar pagamento
no Mercado Pago. Não exige reaplicar cupom com reserva consumida. Formulário de
nova compra fica oculto para plano com tentativa aberta, e falha de consulta deixa
mensagem explícita. Estado sem pagamento foi renomeado para não contradizer a
existência de checkout pendente. Nenhuma mudança de preço, permissão ou cobrança.

Validação: 152 testes/27 arquivos, TypeScript, ESLint e build aprovados.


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


## Player YouTube na Academia — 06/12/2026

Aulas YouTube usam a IFrame API oficial com controles da BASE fora do iframe:
reproduzir/pausar, saltos de 10 segundos, posição, velocidade disponível, som e
tela cheia quando suportada. Carregamento somente após clique, iframe nocookie,
origin explícita, idioma pt-BR, playsinline e rel=0 (sugestões do mesmo canal;
não significa ausência de sugestões). Sem sobrepor/cortar marca, anúncios ou
elementos do provedor. Sem parâmetros obsoletos modestbranding/showinfo.

Progresso é enviado pelo mecanismo existente durante reprodução e ao pausar ou
terminar; posição inicial vem do progresso salvo. Falha/timeout oferece controles
originais, modo sem acompanhamento automático do ponto. Curso sem acesso não
recebe iframe. YouTube não listado continua acessível por quem possuir o link.
O player não representa hospedagem privada nem proteção contra cópia. Nenhuma
chave YouTube necessária. Links watch, youtu.be, mobile, shorts, live e embed
são normalizados, sem preservar parâmetros arbitrários. Vimeo/MP4 mantidos.

No editor, colar em “Link do vídeo (YouTube, Vimeo ou MP4/WebM)”, habilitar
incorporação no YouTube e salvar a aula. Link tem prioridade sobre upload; para
voltar ao arquivo privado do estúdio, limpar o campo de link. Nenhum vídeo foi
publicado automaticamente nem trocado no curso demonstrativo.
Referências: https://developers.google.com/youtube/iframe_api_reference e
https://developers.google.com/youtube/player_parameters .
Validação de uma videoaula real do titular no navegador permanece pendente.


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
