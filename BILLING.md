# Mercado Pago — assinaturas em teste

## Estado atual

Código implementado para checkout hospedado pendente, notificações assinadas,
histórico de tentativas e cancelamento com confirmação. Não está validado de ponta
a ponta com o Mercado Pago: falta cadastrar as credenciais privadas no Supabase e
validar checkout/webhooks com os usuários de teste. O site HTTPS já está publicado.
Produção permanece bloqueada. Nenhuma cobrança real foi iniciada.

O código permite SOMENTE BASE_BILLING_MODE=test. Antes de criar/cancelar/reconciliar,
GET /users/me deve confirmar o vendedor configurado, site MLB e tag test_user.
Prefixo APP_USR não identifica produção/teste. O checkout usa um comprador de teste
@testuser.com e só a conta BASE explicitamente autorizada pode utilizá-lo.

## Configuração segura

No Supabase → Edge Functions → Secrets (nunca chat/GitHub/variáveis VITE_):

- MP_ACCESS_TOKEN: Access Token do vendedor de TESTE brasileiro.
- MP_WEBHOOK_SECRET: segredo da aplicação para validação HMAC das notificações.
- MP_TEST_SELLER_ID: User ID numérico desse vendedor de teste.
- MP_TEST_BUYER_EMAIL: e-mail de uma conta COMPRADORA de teste diferente do vendedor.
- BASE_BILLING_TEST_USER_ID: UUID de uma conta BASE real autorizada para testar.
- BASE_BILLING_MODE: test.
- BASE_SITE_URL: origem HTTPS exata do app, sem caminho ou barra final.

SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY são fornecidos pelo runtime e nunca
expostos ao navegador. Não configurar cobranças reais nesta versão.

Webhook: https://ftrooxptrpdrqkrbzels.supabase.co/functions/v1/base-billing/webhook
Configurar tópicos subscription_preapproval, subscription_authorized_payment e payment
no ambiente de TESTE da aplicação. A disponibilidade real dos campos/notificações
precisa ser confirmada com as credenciais. Esquemas inesperados falham sem conceder acesso.

## Fluxos

- POST /status: apenas informa se a configuração de teste está preenchida; não
  significa teste fim a fim aprovado ou vendedor já validado.
- POST /checkout: JWT por getUser, origem exata, tester autorizado, throttle 30s,
  plano ativo em BRL com preço positivo. Snapshot privado antes de POST /preapproval;
  monthly=1 month, yearly=12 months. Retorna apenas URL HTTPS do checkout brasileiro.
- Tentativa pendente reutiliza o link após consultar o estado canônico. Índice único
  impede duas tentativas abertas por usuário. POST inconclusivo permanece creating:
  não repetir cegamente. Operador deve localizar a assinatura no painel/provedor,
  conferir external_reference, vendedor/valor/periodicidade e reconciliar o ID correto;
  se inexistente, só liberar a reserva após confirmação. Não há reconciliação automática
  dessas falhas de criação nesta entrega.
- POST /history: JWT e dono, últimas 25 tentativas; não é histórico de faturas completo.
- POST /cancel: JWT/dono, confirm=true, GET canônico, PUT status=cancelled, GET novamente.
  Somente após confirmação atualiza o banco. Cancelamento encerra imediatamente o acesso
  vinculado nesta implementação de teste. Não há portal de mudança de plano ou cupons.
- POST /webhook: payload limitado; HMAC SHA-256 sobre manifesto id/request-id/ts,
  tolerância de 5 minutos (segundos/milissegundos). ID da URL deve coincidir com corpo.
  Corpo não é fonte de status, preço, dono ou concessão de premium. Consulta assinatura,
  fatura e pagamento no provedor; confirma vendedor de teste, live_mode=false no
  pagamento, moeda/valor e vínculo com a intenção privada. Não usa data.id como user_id.

Autorização da assinatura sozinha NÃO concede premium. Transação apply_mp_event
serializa por intenção, atualiza pagamentos canônicos por data e estado de assinatura
por versão. Acesso ativo exige assinatura authorized e ao menos pagamento approved
com período ainda válido. Recusados/estornados não contam. Um evento antigo não
sobrepõe estorno mais recente nem versão de cancelamento mais recente.
Período calculado a partir de debit_date da fatura, mês/ano UTC com ajuste de fim de mês.
Não inferir período por data de chegada do webhook nem pela resposta do checkout.

Tabelas billing_intents/billing_payments possuem RLS, sem grants para clientes;
RPC apenas service_role. Histórico publicado por rota autenticada com filtro do dono.
IDs de assinatura em subscriptions usam prefixo mp:. Campo legado stripe_price_id
permanece apenas para preservar histórico, sem uso pelo app.

## Validação e limites

Testes unitários e HTTP com APIs controladas, testes SQL reais com fixtures e rollback,
checagem Deno, tipos, lint e build. Esses testes NÃO comprovam conexão com Mercado Pago.
Antes de produção: testar checkout real de sandbox, comprador/vendedor, primeira cobrança,
renovação, rejeição, pausa, estorno, chargeback, entrega duplicada/fora de ordem, timeout,
cancelamento e retorno ao app. Testar recuperação de webhook perdido e reconciliação
periódica (ainda não implementada); acesso expira no banco independentemente de nova notificação.
Mudança de plano, cupons, faturas completas e ativação real ainda são pendências.

## Documentação oficial consultada

- [Criar assinatura](https://www.mercadopago.com.br/developers/pt/reference/online-payments/subscriptions/create-preapproval/post)
- [Consultar assinatura](https://www.mercadopago.com.br/developers/pt/reference/online-payments/subscriptions/get-preapproval/get)
- [Atualizar assinatura](https://www.mercadopago.com.br/developers/pt/reference/online-payments/subscriptions/update-preapproval/put)
- [Webhooks](https://www.mercadopago.com.br/developers/pt/docs/checkout-pro-orders/resources/notifications/webhooks)
- [Buscar faturas](https://www.mercadopago.com.br/developers/pt/reference/online-payments/subscriptions/authorized-payment-search/get)
- [Contas de teste](https://www.mercadopago.com.br/developers/pt/docs/checkout-pro-preferences/test-accounts)

## Verificação desta entrega

Função implantada v5. Consultas reais: POST /status HTTP 200 configured=false;
POST /checkout e /webhook HTTP 503 MERCADO_PAGO_NOT_CONFIGURED.
SQL de pagamentos executado com rollback; advisor de segurança sem avisos.
Nenhuma conta ou cobrança de teste foi mantida no banco.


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
