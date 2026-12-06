# Mercado Pago — Clube BASE

## Estado verificado em 04/12/2026

O titular escolheu produção e plano anual de R$ 97. Aplicação BASE Gastronomia
ativada pelo titular; webhook salvo no modo de produção para o endpoint abaixo,
com Planos e assinaturas e Pagamentos (legacy). Isso não comprova entrega de eventos.

Backend base-billing v7 implantado, migration 20261204120910 aplicada. Plano real
Clube BASE Anual: year, 9700 centavos, BRL, active=false. Nenhuma assinatura,
tentativa ou pagamento persistido. Não houve cobrança real.

Último POST /status: HTTP 200, test_mode=false, configured=false,
checkout_enabled=false. Parâmetros de produção salvos e conferidos no dashboard e
no runtime. O aviso temporário de falta de permissão sumiu após recarregar a página.
Faltam MP_ACCESS_TOKEN e MP_WEBHOOK_SECRET; campos privados preparados para o
titular colar diretamente. Não declarar integração funcionando sem chaves e E2E.

## Configuração privada de produção

Supabase → Edge Functions → Secrets, nunca GitHub/chat/variáveis VITE_:

- MP_ACCESS_TOKEN: Access Token de produção da aplicação do vendedor real.
- MP_WEBHOOK_SECRET: assinatura secreta do webhook de produção dessa aplicação.
- MP_SELLER_ID: ID numérico da conta recebedora real, conferir no painel.
- BASE_BILLING_MODE: production.
- BASE_BILLING_ENABLED: false durante configuração e verificação.
- BASE_SITE_URL: https://basegastronomia.com.br.

SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY vêm do runtime; jamais do navegador.
Não substituir chaves por textos de exemplo. A cópia automática pelo painel MP
não atualizou a área de transferência: não repetir tentativas ou ler campos ocultos.
Titular deve colar as duas credenciais diretamente nos campos privados e salvar.
As antigas configurações MP_TEST_SELLER_ID/BASE_BILLING_TEST_USER_ID não habilitam
produção e não precisam ser apagadas. Produção não exige comprador de teste.

Webhook:
https://ftrooxptrpdrqkrbzels.supabase.co/functions/v1/base-billing/webhook

## Verificação e abertura

1. Com acesso ao projeto, salvar os parâmetros de produção e as duas chaves privadas.
2. Conferir /status: test_mode=false e configured=true. Configured indica somente
   presença/formato dos parâmetros; não significa vendedor ou pagamento validado.
3. Entrar na BASE como administrador e usar Gestão → Academia → Recebimentos →
   Verificar conexão. POST /verify consulta /users/me, exige ID esperado, MLB e
   ausência da tag test_user em produção. Não cria cobrança nem assinatura.
4. Revisar benefícios/conteúdo real e política de cancelamento. Ativar o plano e
   BASE_BILLING_ENABLED=true somente para a validação controlada autorizada.
5. O titular realiza a operação financeira real. Conferir primeira cobrança aprovada,
   webhook autenticado, liberação no banco e cancelamento. Não chamar concluído sem
   essa evidência. Nenhuma compra é executada automaticamente pela manutenção.

## Fluxos e segurança

- POST /status é público e não retorna chaves/IDs privados.
- POST /verify exige JWT, papel admin/superadmin, origem exata e throttle de 30s.
- POST /checkout verifica usuário por getUser, e-mail confirmado em produção,
  origem exata, vendedor real e plano ativo BRL. Preço/intervalo vêm do banco,
  e-mail do Auth; campos enviados pelo cliente não escolhem preço ou premium.
  Produção fechada retorna indisponibilidade antes de criar tentativa/cobrança.
- Intenção privada contém snapshot e billing_mode. Índice único por usuário/ambiente
  evita tentativas abertas duplicadas. Pendentes reutilizam link canônico. POST
  inconclusivo permanece creating: não repetir cegamente; operador deve localizar
  no provedor e reconciliar o ID após conferir external_reference e condições.
- Periodicidade mensal=1 mês, anual=12 meses. Site informa renovação automática.
- POST /history retorna últimas 25 tentativas do dono e ambiente atual; não é uma
  lista completa de faturas. POST /cancel exige confirmação, consulta canônica,
  atualização no provedor e nova leitura. Continua disponível com checkout fechado.
- Cancelamento encerra imediatamente o acesso nesta implementação; ainda falta
  preservar acesso até o fim do período pago. Estorno/reembolso requer operação
  manual no provedor; não existe automatização de reembolso no portal.
- POST /webhook exige HMAC SHA-256, timestamp com tolerância de 5 minutos,
  correspondência de ID URL/corpo e live_mode do ambiente. Consulta assinatura,
  fatura e pagamento canônicos; valida vendedor, moeda, valor, vínculo e período.
  Autorização da assinatura sozinha não concede premium.
- apply_mp_event serializa por intenção; acesso exige authorized e pagamento approved
  com período válido. Repetição/ordem antiga não reverte cancelamento ou estorno novo.
  Período deriva de debit_date da fatura, com ajuste UTC de fim do mês.
- Tabelas billing_intents/billing_payments têm RLS e não têm grants para clientes.
  RPC de pagamentos só service_role; nova assinatura exige ambiente igual ao registro.
  Credenciais e modo do cliente nunca conferem poderes administrativos.

## Ambiente de teste preservado

BASE_BILLING_MODE=test exige MP_TEST_SELLER_ID, MP_TEST_BUYER_EMAIL de comprador
@testuser.com, BASE_BILLING_TEST_USER_ID autorizado e vendedor com tag test_user.
Pagamento canônico exige live_mode=false. Produção exige live_mode=true. Prefixo
do token não identifica o ambiente. Não reutilizar dados de sandbox em produção.

## Validação e pendências

133 testes/24 arquivos, TypeScript, ESLint e build aprovados. Deno check do backend
aprovado. SQL billing-production, learning-billing e mercado-pago executados no
banco real em transações revertidas: isolamento, ausência de autoatribuição premium,
pagamento obrigatório, repetição/estorno/cancelamento e acesso a aulas/arquivos.
Esses testes controlados não substituem uma cobrança/webhook real do Mercado Pago.

Advisor de segurança completo ainda aponta proteção contra senhas vazadas desativada.
Não chamar auditoria integral limpa. Pendentes: credenciais, verificação de recebedor,
checkout real, renovação/recusa/estorno/chargeback e entrega fora de ordem/duplicada,
reconciliação periódica de eventos perdidos, cupons, mudança de plano, faturas
completas e retenção de acesso após cancelamento. Conteúdo premium real ainda precisa
ser publicado e revisado antes da divulgação comercial.

## Referências oficiais

- [Criar assinatura](https://www.mercadopago.com.br/developers/pt/reference/online-payments/subscriptions/create-preapproval/post)
- [Consultar assinatura](https://www.mercadopago.com.br/developers/pt/reference/online-payments/subscriptions/get-preapproval/get)
- [Webhooks](https://www.mercadopago.com.br/developers/pt/docs/checkout-pro-orders/resources/notifications/webhooks)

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
