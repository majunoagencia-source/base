# Alterações

## 2026-12-01 — Fundação editorial 0.1

- TanStack Start/SSR e vínculo GitHub/Lovable preservados.
- Identidade BASE, homepage editorial, fotografias geradas locais, layout responsivo.
- Seis artigos, treze termos e uma receita demonstrativos, busca, A–Z e porções.
- Navegação compartilhada, breadcrumbs, foco/skip link, checklist e reduced motion.
- Cliente Supabase externo, sem escrita de dados nem sessão global no servidor.
- Arquitetura, proposta relacional, segurança e roadmap documentados.
- Lovable interrompido por créditos; conclusão feita localmente pelo Codex.
- Pendentes: migrations, CMS, Auth, premium/pagamentos, Safari físico e SEO final.

Validação da entrega: lint sem erros, TypeScript sem erros, 14 testes passaram,
build Cloudflare concluído. Navegador Chromium: desktop 1440 px e mobile 390 px,
busca/resultado, menu, porções e checklist; sem imagens quebradas/overflow.
HTML inicial entregue por SSR confirmado por requisição HTTP.
Safari físico, auditoria AA completa e desempenho de produção ainda não executados.

Integração: commit de implementação 34619bc confirmado em latest_commit_sha do
Lovable após push na main. O projeto reportou out_of_credits; a URL de preview
mostrou "Preview temporarily unavailable". Código sincronizado, preview hospedado
não validado e aplicação não publicada. A revisão visual foi feita no servidor local.

## 2026-12-01 — Banco, membros e CMS 0.2

- Quatro migrations no Supabase externo, nove tabelas com RLS e índices.
- Testes SQL de isolamento, anti-autopromoção, publicação e notas privadas passaram.
- Supabase Auth, perfil, favoritos e coleções persistidos.
- CMS de blocos seguros, rascunho/revisão/aprovação/publicação/agendamento, SEO.
- Homepage gerenciável por slots; conteúdo público consultado por SSR e busca.
- UI de cadastro/login e bloqueio de /admin revisados no Chromium, inclusive 390 px.
- 19 testes unitários passaram, TypeScript/lint sem erros e build compilado.
- Pendentes: administrador inicial, e-mail/redirects operacionais, editor rico/upload,
  receitas no CMS, SSR autenticado caso necessário, cursos/biblioteca/pagamentos.

## Etapa 0.3 — Cozinha e ferramentas

Modo Cozinha com uma etapa por tela, progresso local, checklist, cronômetros
simultâneos persistidos por prazo absoluto e Wake Lock quando suportado. Não há
voz nem imagens específicas de etapas ainda. Compras agrupam receitas e unidades
compatíveis; listas locais e cópias privadas na conta. Oito calculadoras com fórmula
visível e referências: hidratação, padeiro, CMV, preço pela meta, rendimento, fatores
de correção/cocção e volume-massa por densidade informada. Resultados salvos são
privados. Impressão usa o navegador; gerador próprio de ficha técnica PDF pendente.

Migration base_member_utilities aplicada e versionada, com RLS testada por usuário.
25 testes passaram; tipagem/lint sem erros e build compilado. Navegador confirmou
70% em 700g/1000g, restauração de etapa após recarregar e lista de compras preenchida.
Pagamentos, cursos e acervo continuam em desenvolvimento.

## 2026-12-01 — Ensino, acervo e billing 0.4

- Cursos/módulos/aulas, progresso e gestão por professor/editor.
- Biblioteca com upload licenciado, storage privado, URL temporária e marcador manual.
- Planos administráveis, assinaturas protegidas, Clube e portal do provedor preparados.
- Edge base-billing v3 implantada; sem secrets retorna 503; produção bloqueada.
- HMAC/replay/payload testados, 28 testes unitários passaram. SQL de premium, storage,
  isolamento, throttle e idempotência passou com rollback. 21 tabelas com RLS.
- Catálogos e telas de acesso restrito verificados no Chromium. Sem materiais ou
  preços de produção inventados. Player/quizzes/certificados seguem pendentes.
- Gateway aguarda confirmação/configuração do usuário; nunca pedir chave no chat.


## 0.4.1 — Mercado Pago escolhido

- Retirada do checkout/portal Stripe e do campo Price na gestão de planos.
- Handler de pagamentos bloqueado durante substituição por Mercado Pago.
- Clube informa assinaturas futuras; documentação registra integração ainda pendente.
- Sem mudanças destrutivas no banco ou cobrança real.


## 0.5 — Integração Mercado Pago restrita a testes

- Checkout hospedado pendente, histórico de tentativas e cancelamento confirmado.
- Assinatura HMAC do manifesto Mercado Pago, consulta canônica e validação de vendedor/valor.
- Snapshot privado do plano e reserva única; não repetir criação inconclusiva.
- Reconciliação transacional: autorização sem pagamento não concede premium; estorno e cancelamento revogam.
- Migration aditiva, RLS/service_role e testes de API/SQL. Sem credenciais ou cobranças reais.
- Fluxo de desenvolvimento exclusivamente por commits GitHub, sem IA Lovable.


## 0.6 — Corrigir funcionamento editorial e leitura premium

- Prévia pública sem conteúdo premium e reader autenticado autorizado pelo banco.
- Remoção de resposta privada após logout/troca de conta e proteção contra resposta atrasada.
- Homepage usa artigos reais por categoria; capa automática sem destaque manual.
- Autoria real do CMS nos cards; sem completar seções/busca com matérias demonstrativas.
- SQL de acesso transacional e testes de SSR/reader/homepage. Documentação antiga corrigida.


## 0.7 — Homepage orientada pela referência em vídeo

- Capa verde/creme com fotografia editorial nova e marca ampliada.
- Destaques manuais, filtros de assunto e dicionário pesquisável/expansível.
- Blocos fotográficos de receita, cultura, ciência e recursos; layout mobile revisado.
- Menus/busca preservados; catálogos em preparação identificados, sem cursos/produtos fictícios.
- Verificação visual desktop, 390 e 320 px; testes de interação e regressão.


## 0.8 — CMS real de receitas e dicionário

- Editor culinário com formulários estruturados, rascunho, revisão e publicação/agendamento.
- Conteúdo publicado integrado ao SSR, homepage, busca, A–Z, cozinha e compras.
- Quantidades fixas/a gosto e informações de autor, equipamentos, alergênicos e fontes.
- Tabela com RLS, validação JSONB e duas migrations; identidade imutável e revisão otimista.
- Testes de formulário, contratos, integração de cálculos/compras e SQL com rollback.
- Capas locais; upload e módulos avançados continuam pendentes, sem simulações silenciosas.

## 2026-12-03 — Prioridade de lançamento

- Registrada decisão de adiar novas fotografias e priorizar operação, administração,
  Mercado Pago em testes, domínio e validação para lançamento.
- Sem alterações no código, banco, credenciais ou hospedagem nesta atualização.

## 2026-12-03 — Recuperação de conta 0.9

- Recuperação reconhecida pelo provider global mesmo quando o link abre outra rota.
- Formulário exige confirmação da nova senha e sessão autenticada para a atualização.
- Logout/troca de conta descartam consultas antigas e limpam permissões anteriores.
- Guia LAUNCH.md registra domínio pretendido e validações operacionais pendentes.
- Sem alterações em banco, DNS, secrets ou pagamentos.

## 2026-12-03 — Consolidação no repositório base 0.10

- Repositório principal alterado por escolha explícita do titular para
  majunoagencia-source/base; módulos de blank-canvas-project-32@a626e2e importados.
- Preservadas homepage/fotografias/receitas/caderno da edição inicial; /conta e
  módulos editoriais, culinários, educacionais e de assinatura agora no mesmo app.
- Cliente Supabase compartilhado; favoritos antigos mantêm destino funcional.
- Novas publicações na home por SSR e links para páginas individuais.
- Histórico de migrations/edge functions preservado sem reaplicação no banco.
- Lint unificado com autorização do usuário; auditoria Oxlint opcional preservada.
- 90 testes passaram, TypeScript/ESLint e compilação verificados. Navegador local
  confirmou formulário de recuperação e capa original. Deploy público verificado
  separadamente após envio; não confundir commit com disponibilidade no domínio.

## 2026-12-03 — Primeiro administrador

- Conta do titular conferida com e-mail confirmado e acesso realizado no Supabase.
- Papel admin atribuído por operação autorizada e registrado em audit_logs.
- Autorização editorial verificada no banco com o contexto autenticado correspondente.
- Sem alteração de código/RLS nem assinatura premium; recarregar a conta para ler papéis.

## 2026-12-03 — BASE Studio 0.11

- Layout administrativo próprio para artigos, receitas/dicionário e ensino/acervo.
- Sidebar, navegação ativa, identidade verde/creme, formulários e estados refinados.
- Resumo editorial a partir de registros acessíveis, busca por título sem acentos,
  filtros de status e lista de publicações com seleção visível.
- Indicadores sem dados ficam indisponíveis; falha de consulta não é exibida como zero.
- Menu móvel com fechamento por Escape; foco visível e redução de movimento respeitados.
- Funcionalidades editoriais e permissões preservadas; sem alteração de banco ou gateway.

## 2026-12-03 — Capa gastronômica 0.12

- Receitas desde a abertura, fotografias individuais e destaques laterais clicáveis.
- Capa manual, faixa horizontal com setas/deslize e seletor rápido de receitas.
- Masthead compacto, tipografia e microinterações editoriais; sem autoplay.
- Escargots à bourguignonne de apresentação, com receita completa e foto ilustrativa
  própria, porções, modo cozinha e compras. Fonte técnica registrada; não testada.
- Alergênicos por receita e referências sem excesso de largura no celular.
- Catálogos reais e exemplos distintos, sem escrita de conteúdo fictício no banco.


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

Validação final 0.13: 109 testes em 20 arquivos, TypeScript, ESLint e build de produção passaram.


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

Validação 0.14: 112 testes/21 arquivos, TypeScript, ESLint, build e teste real de Presence passaram.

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

Validação local 0.15: 117 testes/22 arquivos; home e receita SSR com canonical sem query;
conta/busca/seção futura com noindex; 404 sem canonical; sitemap XML 200 com 12
URLs públicas atuais. HTTP sem execução de JavaScript, sem alegar indexação Google.

Complemento 0.15: www respondeu HTTP 200 sem redirecionamento na auditoria.
Servidor agora prevê 308 de GET/HEAD do alias conhecido para domínio principal,
preservando caminho/query. Outros hosts e métodos não são redirecionados; conferir
na hospedagem após push, pois proxies podem alterar o host visto pelo servidor.

Validação final com redirecionamento: 118 testes/22 arquivos, TypeScript, ESLint e build aprovados.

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

## 0.16 — 04/12/2026

Auditoria de links, controles e conteúdo em AUDIT.md. Menu da home e CTA Academia
apontam aos módulos, lupa abre busca global, rodapé corrigido, resumos sem minutos
fictícios e vitrines futuras sinalizadas. Conta ganhou atalhos por papel. Corrigido
carregamento de lista de compras com receitas publicadas. Busca ganhou botão e
estado sem resultados. Inventário do banco confirmado sem fabricar publicações.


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


## Auditoria de cadastro e compra — 04/12/2026

Leia CHECKOUT-AUDIT.md e CHECKOUT.md antes de alterar pagamentos ou estimar prontidão.
Corrigidos feedback de cadastro, saudação, elegibilidade da conta, erros de cupom e
hierarquia de preço/layout. Compra antes da conta e Card Payment Brick preparados
com migration 20261204220051; criação direta e cartão permanecem fechados até SMTP,
Public Key e testes reais. Templates em português em auth/templates ainda não
publicados: painel Supabase exige SMTP próprio. Não declarar entrega financeira E2E.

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


## 06/12/2026 — Auditoria de prontidão

- Inventário real de conteúdo e demonstrações, rastreamento público e prioridades em docs/AUDIT-2026-12-06.md.
- Consulta de assinatura limitada a 15s com cancelamento e nova tentativa.
- Corrigidos texto antigo do Mercado Pago e explicação de produto demonstrativo.
- Biblioteca informa pesquisa sem resultados; falhas de gravação liberam cálculo/marcador para tentar de novo.
- Sem novas cobranças, alteração de papéis ou preenchimento fictício do CMS.
