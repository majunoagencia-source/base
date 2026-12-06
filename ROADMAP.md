# Continuidade da BASE — repositório consolidado

Atualizado em 03/12/2026, etapa 0.13.

PRIORIDADE DE RETOMADA: academia interna implementada; consultar ACADEMY.md e a seção
0.13 ao final deste arquivo. Próximos passos antigos abaixo são histórico, não status atual.
Recuperação de senha e administrador do titular já foram concluídos e confirmados.

## Destino correto

- Principal: majunoagencia-source/base, branch main, escolhido explicitamente pelo titular.
- Domínio: https://basegastronomia.com.br, hospedagem/deploy GitHub na Hostinger.
- Origem dos módulos consolidados: blank-canvas-project-32 no commit a626e2e.
- Base de destino antes da integração: f708ccd. Histórico publicado preservado.
- Supabase externo continua ftrooxptrpdrqkrbzels. Não criar outro app/banco.
- Não usar IA/send_message Lovable. Desenvolvimento e commits diretamente no GitHub.

## Consolidação implementada

- Homepage original, fotografias public/base, receitas e caderno inicial preservados.
- /conta com cadastro, login, recuperação, confirmação de nova senha, perfil,
  favoritos e coleções. Recuperação capturada globalmente mesmo ao entrar pela home.
- Fachada antiga e módulos novos compartilham um único cliente Supabase no navegador.
- /membros preservado para caderno/receitas da primeira edição. Links desses favoritos
  na conta consolidada voltam às preparações da homepage, evitando páginas ausentes.
- /admin: CMS completo desta etapa, RLS, revisão e publicação de artigos.
- /editor-culinario: receitas e dicionário publicados pelo catálogo Supabase.
- Rotas públicas individuais, artigos premium com RLS, pesquisa e dicionário A–Z.
- /cozinha/$slug, /compras e /ferramentas: etapas, cronômetros, listas e cálculos.
- /academia, /cursos/$slug, /aulas/$id, /biblioteca, /gestao e /clube importados.
- Homepage original agora carrega novas publicações em SSR com links individuais;
  navegação de recursos oferece acesso aos módulos consolidados.
- database/migrations e edge/base-billing importados como fonte/histórico do mesmo
  Supabase. Migrations já aplicadas não foram executadas novamente.
- Mercado Pago continua exclusivo para testes e bloqueado sem secrets configurados.

## Verificações desta integração

- 90 testes em 16 arquivos, TypeScript e ESLint passaram.
- Build de produção concluído; repetir após qualquer alteração de código.
- Navegador local: capa original e /conta → Recuperar acesso; sem overflow móvel.
- Instalação local corrigida com Bun install --frozen-lockfile --force após detectar
  duplicação de React no node_modules. bun.lock e versões de dependências preservados.
- Por autorização explícita do titular, lint foi unificado com ESLint. Oxlint segue
  como lint:strict opcional, sem apagar regras ou dependências. Essa auditoria ainda
  possui apontamentos; não declarar que passou. Antes da migração já havia 100.
- Sem mudanças de dados/RLS, sem atribuição administrativa, sem envio de cobrança.
- Antes do novo push, /conta no domínio retornava HTTP 404. Conferir o deploy depois
  do push: GitHub atualizado não comprova a implantação na hospedagem.

## Próximos passos operacionais

1. CONCLUÍDO: HTTP 200 e formulário de /conta confirmados no domínio após o deploy.
2. Solicitar novo e-mail de recuperação e concluir definição de senha pelo titular.
   Convites antigos com otp_expired não devem ser reutilizados. Site URL do Auth
   precisa corresponder ao domínio verificado; o titular informou que a alterou.
3. Conferir e-mail confirmado/UUID da conta do titular antes de atribuir admin.
4. Validar uma edição/publicação real com essa conta. Não promover primeiro cadastro.
5. Configurar secrets TESTE Mercado Pago conforme BILLING.md, validar E2E e só depois
   discutir produção. Não pedir secrets no chat nem colocá-los no repositório.
6. Conteúdos reais, upload editorial de imagens, papéis/contas, histórico editorial,
   comentários, player, avaliações, certificados, SEO/canonical/sitemap, LGPD e QA.
7. Expansões ainda futuras: atlas, ingredientes, afiliados reais, newsletter, IA,
   comunidade e ferramentas profissionais adicionais. Novas fotografias foram adiadas.

## Retomada

Ler AGENTS/ARCHITECTURE/DATABASE/SECURITY/LAUNCH/BILLING/ASSETS. git pull --ff-only.
Rodar bun run typecheck, bun run lint, bun run test, bun run build. Não reescrever
histórico nem voltar a enviar mudanças ao repositório de origem sem nova instrução.


## Resultado público da consolidação

Commit de código 69f724a, publicado em basegastronomia.com.br. /conta retornou HTTP
200 e o navegador confirmou os controles. Solicitação real de recuperação aceita;
aguardar o titular abrir o novo e-mail e definir a senha antes de verificar e
atribuir permissão administrativa. Não houve confirmação manual de e-mail, acesso
ao Gmail, atribuição de papel, cobrança ou uso da IA Lovable nesta entrega.

## Administração inicial — 03/12/2026

Titular concluiu confirmação de e-mail e definiu senha. Conta conferida no Auth;
papel admin atribuído por operador autorizado somente ao UUID verificado, com
registro administrativo. Autorização editorial confirmada sob role authenticated.
Nenhuma autopromoção pública, mudança de RLS ou concessão de assinatura premium.
O titular deve recarregar a sessão e acessar /admin; navegação autenticada na conta
real ainda depende dele. Não versionar e-mail, UUID ou senha pessoal neste registro.

## Painel BASE Studio — 03/12/2026, etapa 0.11

/admin, /editor-culinario e /gestao compartilham um shell administrativo dedicado:
sidebar verde, marca editorial, navegação funcional, barra de conta e layout móvel.
Header/footer públicos não se repetem nesses painéis. Publicação e banco preservados.

/admin ganhou resumo das publicações acessíveis, revisão, status publicados/agendados
e destaques (rascunhos para autores), busca sem acentos, filtros e lista selecionável.
Em carregamento/erro, indicadores exibem travessão, nunca zero inventado. Sem métricas
financeiras, usuários ativos ou dados simulados. Campos, capas, blocos, revisão, SEO,
prévia e destaques mantêm suas funções. Sidebar móvel fecha por Escape e devolve foco.

Validação: 93 testes na suíte; três novos testes de painel cobrem busca/filtro/edição,
indicadores em sucesso/falha e menu móvel. Tipos/lint e build verificados. Revisão
visual desktop/móvel usou harness local fora do repo, sessão simulada e dados de teste
explicitamente identificados, sem consultar ou gravar dados privados. Sem overflow.
Isso não substitui o teste operacional na conta real do titular após o deploy.

Publicação 0.11 confirmada em https://basegastronomia.com.br/admin: HTTP 200 e novo
shell BASE Studio presentes no HTML servido após o commit d06c64a. A revisão visual
com formulários utilizou harness local controlado; a sessão real permanece do titular.

## Abertura de revista 0.12 — receitas desde o topo

Homepage agora abre com receitas, imagem principal e dois destaques laterais com
destinos reais. RecipeOpening em src/components/home recebe catálogo culinário e
publicações pelo loader SSR. Publicações laterais respeitam a ordem dos destaques.
Receitas reais substituem exemplos na abertura; não são preenchidas com demos.
Sem receitas publicadas, a apresentação inclui escargots, pão de queijo e três
receitas iniciais, sempre sinalizadas. Destinos do caderno inicial preservados.

Capa manual com anterior/próxima e foco de teclado preservado; faixa horizontal
com setas ligadas ao scroll real e deslize nativo; seletor de receitas no topo.
Sem autoplay. Animações discretas respeitam redução de movimento. Masthead mais
compacto e tipografia refinada. Restante da homepage e painéis preservados.

Escargots: receita demonstrativa completa, ingredientes escalonáveis, modo cozinha,
compras e imagem própria gerada por IA em public/base/escargots.jpg. Não testada
pela BASE; referência técnica em receitas/ASSETS, sem avaliações inventadas. Não
foi cadastrada como publicação real no banco. Atualizada a renderização para usar
alergênicos específicos de cada receita; referências longas quebram linha no móvel.

96 testes passaram na suíte. Tipos, ESLint e build verificados; navegador confirmou
capa manual, faixa com scroll, imagens, links, página de escargots, porções (4→5,
24→30 escargots), alergênicos e ausência de overflow em largura móvel. Safari físico
não testado. Nenhuma alteração de esquema, permissões, planos ou gateway.

Deploy 0.12 confirmado: homepage com magazine-opening e página
/receitas/escargots-a-bourguignonne retornaram HTTP 200 no domínio após o commit
e448f3f. Receita identificada como apresentação, com foto ilustrativa. Código
versionado e publicado sem usar a IA Lovable ou alterar dados no Supabase.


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


Deploy 0.13 confirmado no domínio em 03/12/2026 após o push 1c397ab: novas rotas
/verificar/invalid, /certificados/UUID e sala /aulas/UUID responderam HTTP 200 com
títulos novos; verificação de código inválido mostra certificado não encontrado.
/gestao respondeu HTTP 200. Isso confirma implantação, não upload/autenticação E2E
com conteúdos reais. Testes e limitações operacionais estão em ACADEMY.md.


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

Deploy 0.14 confirmado por HTTP no domínio: home HTTP 200 com base-online e rótulo
do contador no HTML após db7d0d1. Teste de conexão real foi feito em canal isolado;
revisão visual no navegador publicado pendente, pois nenhum navegador de automação
estava disponível nesta sessão. Não declarar revisão visual concluída.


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

Ajuste adicional de alias: reconhece Host e x-forwarded-host com correspondência
exata ao www conhecido quando o proxy reescreve a URL interna. Destino continua
fixo, sem aceitar domínio externo; testes de proxy passaram. Verificação pública
do 308 segue obrigatória antes de declarar o redirecionamento concluído.


Deploy 0.15 confirmado em 04/12/2026: sitemap XML 200 com 12 URLs públicas;
receita SSR com canonical sem query e origem França; 404 com noindex sem canonical;
gestão com noindex. Alias www retornou 308 para domínio principal preservando
/conta e query após os commits f8ef326/e2b0dac/5cf5379. Home e conta no domínio
principal mantêm 200, sem loop. robots anuncia sitemap. Não equivale a indexação
Google ou validação de Search Console. Suite final 118 testes, tipos/lint/build aprovados.

## Retomada após auditoria 0.16 — 04/12/2026

Ler AUDIT.md e docs/audits/navigation-2026-12-04-before.json. 47 URLs e 22 imagens
públicas verificadas inicialmente, sem 404/âncoras inexistentes. Principal defeito:
menu da home preso à apresentação, módulos reais escondidos no rodapé. Corrigido.
Banco sem conteúdo editorial/educacional publicado; isso é uma pendência central,
não atribuir percentual de prontidão apenas pela quantidade de telas.
Próximos: conteúdo revisado, primeiro curso/material real, QA autenticado, planos
comerciais e gateway teste. Perfis/afiliados/newsletter/atlas ainda exigem código.


Validação 0.16: 121 testes/24 arquivos, TypeScript, ESLint e build aprovados.
Varredura local após correções: 44 URLs alcançáveis, sem falhas HTTP ou âncoras
inexistentes; 22 imagens verificadas. Navegador a 390 px sem overflow da página;
menu abriu Academia, busca explícita por escargots retornou um resultado.


Deploy 0.16 confirmado no domínio após 47cadca: home com menu real e CTA Academia,
44 URLs alcançáveis rechecadas sem falhas HTTP/âncoras; 22 imagens acessíveis.
Navegador publicado confirmou menu Academia → /academia e busca por escargots
com um resultado. Evidência: docs/audits/navigation-2026-12-04-after.json.
Os catálogos vazios permanecem identificados; não foram preenchidos com simulações.


## Configuração no painel Mercado Pago — 04/12/2026

Aplicação BASE Gastronomia criada com produto Assinaturas após aceite explícito
do titular aos termos. Painel apresentou contas brasileiras de vendedor/comprador
de teste e credenciais sandbox associadas ao vendedor de teste; nenhuma conta
real adicional foi aberta e nenhuma cobrança foi iniciada.

Webhook salvo no Modo de teste para o endpoint base-billing/webhook do projeto
Supabase existente. Eventos selecionados: Planos e assinaturas e Pagamentos (legacy).
Painel confirmou assinatura secreta gerada e configuração salva. Modo de produção
não foi configurado. Isso NÃO confirma entrega/validação de eventos no backend.

Pendente: login do titular no dashboard Supabase, Secrets privados (sem valores em
chat/GitHub), identificação verificada de comprador/tester, plano de teste e E2E.
Verificar o e-mail real do comprador de teste; não inferir a partir do nome de usuário.
Endpoint /status permanece a referência para configuração; última checagem antes
da configuração externa: HTTP 200, configured=false, sem CORS da origem principal.
Nenhuma chave, senha, código de verificação ou token de reautenticação foi gravado
no repositório. Não marcar integração ou pagamentos como funcionando ainda.


## Parâmetros privados iniciais — 04/12/2026

Login no dashboard do projeto correto confirmado. Cadastrados e conferidos os
nomes BASE_BILLING_MODE, BASE_SITE_URL, MP_TEST_SELLER_ID e
BASE_BILLING_TEST_USER_ID no armazenamento privado de Secrets. Valores de conta
e identificadores não foram copiados para o GitHub. Preparados campos vazios de
MP_ACCESS_TOKEN e MP_WEBHOOK_SECRET; ainda não transferidos. Comprador de teste
ainda requer identificação de e-mail verificada. Sem plano/checkout/cobrança.
HTTP /status confirmado 200, configured=false; CORS agora permite o domínio principal.


## Transferência de credenciais autorizada, pendente de colagem manual

Em 04/12/2026 o titular autorizou explicitamente transferir o Access Token de
teste e a assinatura secreta MP para os Secrets privados do projeto BASE. Não
pedir essa autorização novamente. A área de transferência acessível à automação
retornou texto antigo de configuração após os botões Copiar (inclusive tentativa
nativa); nenhuma credencial foi recuperada ou salva. Um teste de colagem confirmou
o conteúdo antigo e o campo foi imediatamente limpo, sem salvar. Ambos os campos
MP_ACCESS_TOKEN e MP_WEBHOOK_SECRET ficaram vazios/preparados.

Próximo: titular cola os dois valores diretamente no dashboard privado e salva;
conferir nomes persistidos e /status. E-mail do comprador de teste ainda precisa
de confirmação; não interpretar apenas presença de Secrets como E2E aprovado.
Nenhuma chave foi publicada no chat/repositório nem enviada a endpoint de teste.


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

Deploy confirmado no domínio após 52b8416/a745ddc: /clube e /gestao HTTP 200;
assets publicados incluem checkout_enabled, aviso de renovação automática e
Verificar conexão. Confirma entrega do código, não autenticação ou pagamento real.


## Credenciais cadastradas — 04/12/2026

Após colagem manual pelo titular, POST /status confirmou HTTP 200, test_mode=false,
configured=true, checkout_enabled=false. Isso comprova presença dos parâmetros,
não validade das chaves ou do recebedor. Verificação /verify ainda pendente: navegador
abriu /gestao e /conta sem sessão BASE. Titular deve entrar na conta administrativa
para consultar a conexão. Plano anual permanece inativo; nenhuma cobrança iniciada.


## Recebedor verificado — 04/12/2026

Sessão administrativa real da BASE confirmada no navegador. Em /gestao, botão
Verificar conexão retornou: Conta recebedora verificada em produção. Novas
assinaturas desativadas. A consulta autenticada validou /users/me, ID recebedor
esperado, site MLB e ambiente real. Nenhum valor de credencial foi lido ou copiado
para o repositório. Isso não valida a assinatura HMAC em evento real nem uma cobrança.
Plano anual ainda inativo; checkout fechado. Pendentes validação financeira pelo
titular, webhook real e revisão dos limites descritos neste documento/BILLING.md.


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

Validação 0.18: 141 testes/25 arquivos, TypeScript, ESLint, build e Deno check
aprovados. Backend de cupons implantado como base-billing v10.


## Validação real preparada — 04/12/2026

Deploy de a9c8692 confirmado no domínio: formulário Cupons de desconto presente.
Pelo painel autenticado, cadastrado cupom de 98%, um uso, restrito à conta do titular,
válido até 06/12/2026 23:59 no horário local usado no formulário. Plano anual ativo.
Runtime confirmou test_mode=false, configured=true, checkout_enabled=true e
validation_only=true. BASE_BILLING_VALIDATION_USER_ID restringe o checkout ao titular
e obriga uso de cupom; não é abertura comercial para outros membros.

Navegador publicado /clube confirmou aplicação autenticada: de R$ 97 para R$ 1,94
por ano, aviso de mesmo desconto nas renovações e botão Assinar por R$ 1,94.
Cupom aplicado não consome uso nem cria assinatura: usado 0/1, banco sem intenções
e pagamentos. Próximo passo é o titular abrir o checkout e pagar, conferindo o
valor no provedor. Depois verificar notificação assinada, pagamento e acesso real,
cancelar recorrência de validação com o titular e fechar a janela restrita.
Não houve confirmação de que o provedor aceitará esse valor até abrir seu checkout.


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

Validação: 141 testes/25 arquivos, TypeScript, ESLint e build aprovados.
Deploy d351393 confirmado: homepage HTTP 200 com título do curso, descrição
demonstrativa e link direto; Academia e página individual também HTTP 200.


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


## Causa comprovada e checkout recuperado — 04/12/2026

Diagnóstico canônico encontrou assinatura já criada. Logs sanitizados indicaram
falha de schema no campo version; resposta real não fornecia revisão numérica no
formato exigido. Normalização passa a usar last_modified canônico (milissegundos
UTC), com fallback apenas a version numérico válido. Nunca usar horário de chegada
ou inventar revisão zero; preserva ordenação de cancelamentos e pagamentos.

Backend v15 implantado. Gestão autenticada confirmou: Assinatura localizada e link
recuperado. Nenhuma nova assinatura ou cobrança foi criada. Intenção existente
passou de creating para pending e recebeu URL/ID; apenas uma intenção, sem pagamentos
ou assinaturas pagas no banco. Uso do cupom permanece uma reserva, não novo uso.

Clube oferece Continuar pagamento desta assinatura para pendentes, usando o snapshot
privado e a validação canônica; não precisa reaplicar cupom esgotado. Marcador
opcional de sessão preserva retorno de URLs antigas; pagamentos novos usam marcador
na back_url. Retorno não libera acesso sem confirmação persistida pelo servidor.
Meu espaço publicado foi conferido: sem pagamento, informa ausência de acesso pago.

Validação: 152 testes/27 arquivos, tipos, ESLint, build e Deno check aprovados.
Fluxo de compra real e webhook continuam pendentes de ação financeira do titular.
O curso demonstrativo é público e não contém aulas; não representa prova de entrega
de conteúdo premium. Usar aluno comum e aula restrita identificada para esse E2E.


## Conteúdo restrito para validar entrega — 04/12/2026

A apresentação Gastronomia funcional com chef Max Cerqueira agora possui um módulo
e uma aula textual explicitamente chamada Validação de acesso — aula demonstrativa.
Curso premium, aula publicada sem free_preview; descrição atualizada. Não há vídeo,
material ou certificado. É conteúdo temporário de validação, não curso completo.

Teste transacional no banco real usando essa aula: membro gratuito não leu; fixture
com período pago ativo leu. Usuário e assinatura de fixture integralmente revertidos.
Nenhuma chamada financeira no teste. Pagamento/webhook reais continuam pendentes.
Solicitado ao titular outro e-mail para testar como aluno sem poderes administrativos.

Deploy 2cdb2c9 confirmado no domínio: Clube autenticado mostra intenção existente
Aguardando autorização, R$ 1,94 e botão Continuar pagamento desta assinatura.
Visitante recebe /conta?next=clube; Meu espaço exibe status pago do banco.
Backend v16 alinhado ao código. Nenhuma nova compra executada na verificação.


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

Deploy 543e3f2 confirmado por HTTP e navegador. Janela antiga da BASE precisou
recarregar para receber os novos controles. Caminho observado: destaque no topo
da home → curso → Assinar o Clube e acessar este curso → continuação da intenção
existente → checkout oficial Mercado Pago, tela Como você prefere pagar?, produto
Clube BASE Anual. Nenhum meio de pagamento selecionado e nenhuma compra confirmada.
Banco imediatamente antes: uma intenção pending por 194 centavos, zero pagamentos.
Preço do snapshot preservado; titular deve conferir o resumo final antes de pagar.
Ainda pendentes pagamento, webhook real e entrega a conta comum de aluno.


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

Validação desta entrega: 161 testes/28 arquivos, TypeScript, ESLint, build e Deno
check aprovados. Função base-billing v17 publicada; BASE_PIX_ENABLED=true salvo
com confirmação visual. A compra real e o webhook de aprovação seguem pendentes.

Publicação 153ccd3 conferida no domínio real: sessão autenticada mostra a tentativa
pendente de R$ 1,94, botão Prefiro pagamento único por Pix e confirmação da troca.
Nenhum cancelamento enviado, nenhum CPF preenchido e nenhum Pix criado/pago.
/status confirmou produção, configurado, pix_enabled e validation_only verdadeiros.
Próximo passo manual: titular confirma troca, preenche CPF no site e paga uma vez;
depois conferir pedido/pagamento canônico, webhook e acesso. Regressão SQL de cupons
também passou após a migration Pix, com rollback.


## Auditoria de cadastro e compra — 04/12/2026

Leia CHECKOUT-AUDIT.md e CHECKOUT.md antes de alterar pagamentos ou estimar prontidão.
Corrigidos feedback de cadastro, saudação, elegibilidade da conta, erros de cupom e
hierarquia de preço/layout. Compra antes da conta e Card Payment Brick preparados
com migration 20261204220051; criação direta e cartão permanecem fechados até SMTP,
Public Key e testes reais. Templates em português em auth/templates ainda não
publicados: painel Supabase exige SMTP próprio. Não declarar entrega financeira E2E.

Conferência adicional: o Supabase tinha Site URL da home e nenhuma Redirect URL.
Adicionado e confirmado visualmente apenas https://basegastronomia.com.br/conta,
sem wildcard. Cadastro, reenvio, recuperação e magic link apontam para essa rota.
A entrega e abertura de mensagem real continuam pendentes de SMTP.

Validação: 172 testes/30 arquivos aprovados; regressões específicas de cadastro e
recuperação passaram novamente após o ajuste de nome/retorno. TypeScript, ESLint,
build e Deno check aprovados. base-billing v19 publicada com compra direta/cartão
fechados, sem credenciais novas ou cobranças. Banco sem fixtures de testes.

Revisão final: 173 testes/30 arquivos aprovados. Card Payment exclui débito/pré-pago
e o servidor confere payment_type_id/status ativo no catálogo oficial antes de
reservar ou cobrar. Cotação fica em carregamento até identificar sessão/histórico,
para não exibir R$ 97 transitoriamente a uma conta com compra de R$ 1,94.
base-billing v20 publicada; novas flags ainda fechadas. Layout ae49a94 conferido
no domínio com a conta original, snapshot de R$ 1,94 e identidade visível.
Override mobile não foi aplicado pelo navegador (largura permaneceu 1265px);
portanto não registrar validação real a 390px nem Safari nesta entrega.

Continuidade externa: na conferência final o QR do Mercado Pago passou a indicar
limite de tentativas. Aberta a alternativa oferecida pelo próprio serviço: SMS,
WhatsApp ou ligação ao telefone já cadastrado. Nenhum código solicitado, recebido
ou preenchido pelo agente. Próximo passo do titular é concluir essa verificação
na aba aberta para disponibilizar a Public Key. SMTP ainda sem resposta/configuração.

Verificação do titular concluída: credencial pública da aplicação BASE lida no
painel oficial e salva como MP_PUBLIC_KEY nos Secrets do Supabase, com toast de
sucesso e registro confirmado. Nenhum valor de credencial incluído no GitHub.
Compra direta e cartão permanecem fechados até SMTP/envio real e validação.
Pendência atual do titular: informar serviço de e-mail disponível para configurar
o remetente e publicar templates em português. Nenhuma cobrança realizada.


## E-mail próprio validado — 06/12/2026

SMTP Hostinger salvo pelo titular (smtp.hostinger.com, porta 465), remetente
contato@basegastronomia.com.br, nome BASE — Portal Gastronômico. Senha inserida
exclusivamente pelo titular no Supabase, nunca lida nem versionada pelo agente.
Confirmação, magic link, recuperação e convite publicados em português, com
prévias conferidas sem o conteúdo antigo em inglês. Um teste de magic link foi
aceito pela API; titular confirmou recebimento na caixa de entrada do Gmail.
SPF público inclui Hostinger e DMARC está em p=none; DKIM não foi verificado.

Preparada abertura somente para validação restrita da compra direta e cartão.
O cupom anterior já estava reservado: novo cupom de 98% com um uso, por 48h e
restrito à mesma conta; cotação confirmada em 194 centavos sem reservar compra.
Contador anterior preservado. A tentativa recorrente pendente deve ser encerrada
pelo titular antes de comprar pelo novo checkout; nenhum cancelamento automático.
Troca pendente usa pending_only: se o provedor já autorizou a assinatura, recusa
o cancelamento desse fluxo. Opção legada de transferência Pix fica oculta com
compra direta aberta, evitando tentar transferir uma reserva mais antiga que 24h.

Validação: 174 testes/30 arquivos, TypeScript, ESLint, build e Deno aprovados.
Pagamento real, webhook de aprovação e acesso de aluno comum continuam pendentes.


## Checkout restrito ativo — 06/12/2026

BASE_ACCESS_EMAIL_READY, BASE_CARD_ENABLED e BASE_PURCHASE_ENABLED estão ativos;
a restrição de validação por conta permanece. Status público conferido e cotação
real retornou 194 centavos; outra conta foi recusada com HTTP 403. Consultas não
criaram pedidos ou cobranças. Recebimento do magic link na caixa de entrada foi
confirmado pelo titular.

Deploy conferido no domínio: botão “Escolher o checkout da BASE” abre a confirmação
para encerrar somente a tentativa recorrente pendente. Confirmação foi preparada,
mas cancelamento e pagamento não foram executados pelo agente. Próximo passo do
titular: confirmar encerramento, usar BASEVALIDA98B no novo checkout, conferir
R$ 1,94 e pagar por Pix ou cartão. Cupom restrito à conta de validação, um uso,
validade de 48 horas desde sua criação. Contador do cupom antigo preservado.

Ainda não validado: pagamento aprovado real, webhook correspondente, envio de
acesso após compra e entrega premium para aluno comum. Não declarar lançamento
comercial geral nem conclusão financeira até conferir essas evidências.


## Recuperação da conferência de cobrança — 06/12/2026

Corrigida espera sem saída em /clube: falhas e indisponibilidade mostram tentativa
manual; consultas têm prazo de 20 segundos, ignoram respostas atrasadas e mantêm
compra bloqueada sem histórico confirmado. Atualização do objeto da mesma conta
não reinicia a conferência; mudança de usuário continua limpando o estado.
Regressão cobre rejeição e consulta que nunca responde. Verificações: 176 testes
em 31 arquivos, TypeScript, ESLint e build aprovados.
No navegador público, após recarregar, a tentativa antiga apareceu cancelada e
o formulário da compra direta ficou disponível. Nenhum pagamento realizado pelo
agente; aprovação financeira e entrega pós-pagamento continuam pendentes.


## Primeira aprovação real por Pix — 06/12/2026

Consulta de produção confirmou compra direta Pix aprovada, 194 centavos, desconto
de 98%, identificador do pagamento presente e conta vinculada. A assinatura está
ativa com término em 06/12/2027. O registro contém tentativa de envio de e-mail
após aprovação; recebimento dessa mensagem específica ainda não confirmado.
Nenhuma aprovação manual ou alteração financeira executada pelo agente.

A aprovação persistida comprova reconciliação e liberação no banco, mas não
isola se o processamento ocorreu via webhook ou consulta de status. Ainda
pendentes: evidência específica do webhook, entrega da mensagem pós-compra,
validação de acesso com aluno sem privilégios administrativos e cartão real.
A restrição comercial por conta permanece; não ampliar lançamento automaticamente.


## Vendas abertas ao público — 06/12/2026

Por solicitação expressa do titular, removida a configuração
BASE_BILLING_VALIDATION_USER_ID. Status de produção confirmou validation_only=false,
purchase_enabled=true e card_enabled=true. Cotação sem sessão para e-mail sem
vínculo com a conta do titular retornou HTTP 200, 9700 centavos e nenhum cupom.
Não foi criado pedido nem executada cobrança na verificação. Plano anual R$ 97
preservado; compra direta oferece 12 meses sem renovação automática. Checkout
recorrente continua opcional e identificado. Cupons de validação mantêm suas
restrições e contadores; abrir vendas não concede desconto de 98% ao público.

Removido aviso desatualizado de compra sem cadastro “em preparação”. Aprovação
real por Pix e acesso anual já conferidos na conta do titular; não confundir com
validação de cartão real ou de acesso usando aluno sem privilégios administrativos.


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

Verificações do player: suíte completa com 183 testes aprovada; mais dois testes
do carregador oficial (erro, timeout e recuperação) aprovados separadamente.
TypeScript, ESLint e build aprovados. Testes usam API simulada, sem simular
publicação de aulas nem atribuir validação real de reprodução no Safari.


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

Validação desta entrega: 214 testes em 36 arquivos, TypeScript, ESLint, build e
Deno aprovados. SQL transacional executado e revertido; zero eventos e zero
fixtures de autenticação ao final da conferência. Job diário ativo. Advisor sem
novos alertas sobre as tabelas criadas; avisos antigos continuam documentados.


Conferência pública concluída: /gestao#estatisticas exibiu os três totais reais
zerados, data inicial e exclusão de navegador ativa na sessão administrativa.
Filtro alterado de 30 para 7 dias e relatório atualizado com sucesso; apresentação
desktop conferida no navegador. Uma ingestão HTTP controlada retornou recorded=true;
o evento identificado de verificação foi removido imediatamente e seus hashes
conferidos. Nenhuma visita fictícia foi mantida. Não alegar teste real em Safari
ou validação mobile nesta entrega.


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

Validação técnica: 218 testes/37 arquivos, TypeScript, ESLint e build aprovados.
Deno analytics aprovado; SQL de permissões executado com rollback. Ainda falta
conferência visual do deploy no domínio antes de declarar publicação concluída.


## Validação pública da nova identidade — 06/12/2026

Confirmados no domínio: capa coral, fotografias, seis cards demonstrativos,
pausa e avanço manual de slides, navegação lateral de cursos, prévia em dialog,
loja identificada e página de perfil demonstrativo. /gestao carregou a curadoria
com dados reais; salvar identidade e salvar card existente retornaram sucesso,
preservando seus valores. Não foram criadas ofertas ou credenciais fictícias.

Revisão visual identificou legenda com contraste insuficiente na foto da capa e
espaço excessivo em coleções curtas: corrigidos cor da legenda e preenchimento
de faixas com 1/2/3 cards, além de grade de duas matérias. Desktop conferido;
tentativa de viewport mobile falhou por timeout, e dimensão padrão foi restaurada.
Não declarar Safari/iPhone ou mobile validados. Após ajustes, 218 testes, tipos,
lint e build novamente aprovados.

Publicação final confirmada por HTTP no domínio: resposta 200, seis cards de
curso e marcação do ajuste de largura presentes no HTML entregue por SSR.
Commit de interface 9b72802 enviado à main. Configurações e card demonstrativo
foram salvos pelo painel com retorno de sucesso, preservando seus dados.


## Auditoria completa — 06/12/2026

Relatório atual: [docs/AUDIT-2026-12-06.md](docs/AUDIT-2026-12-06.md).
Rastreamento SSR: 56 páginas e 19 imagens, sem falhas públicas de destino encontradas.
Não equivale à validação de todos os botões. Banco: nenhum artigo/registro culinário
publicado no CMS, 1 curso/1 aula sem vídeo, nenhum arquivo de aula ou PDF publicado.
Vitrine contém 6 cursos, 3 produtos e 2 profissionais demonstrativos. Priorizar
conteúdo real e jornada de aluno comum; não anunciar demonstrações como benefícios.
Corrigidos timeout da consulta de assinatura, texto antigo de pagamentos, prévia
de produtos, pesquisa vazia da biblioteca e recuperação de erro ao salvar cálculos/marcadores.
Inspeção visual nesta sessão indisponível por timeout; mobile/Safari seguem pendentes.
Próximos passos e critérios comerciais constam no relatório.

Validação da auditoria: build/tipos/lint da primeira rodada aprovados, 13 testes
focados aprovados. Suíte integral ainda não aprovada nesta sessão: timeouts de
workers no pool padrão e conflitos de isolamento no pool VM alternativo. Repetir
a suíte completa em ambiente estabilizado, sem afirmar que 220 testes passaram.

Deploy da auditoria confirmado por HTTP: novos textos da biblioteca e dos produtos
presentes no domínio após 8d363a0. Repetição final de tipos e lint terminou com
saída zero. Continuam pendentes a suíte integral em ambiente estabilizado, a
inspeção visual/mobile e os critérios comerciais do relatório de auditoria.
