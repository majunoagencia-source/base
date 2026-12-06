# Operação do checkout de compra direta

Leia CHECKOUT-AUDIT.md e BILLING.md. Repositório base/main; Supabase externo.
Novo fluxo de compra anual sem cadastro anterior está implementado, mas não aberto.

## Rotas da função base-billing

- purchase-quote: e-mail/nome/plano/cupom; cotação exclusivamente no servidor.
- purchase-create: reserva atômica e POST Payments API com idempotência por UUID.
- purchase-status: UUID e token de comprovante; apenas consulta/reconciliação canônica.
- purchase-access: comprovante e pedido aprovado; solicita link de entrada no e-mail
  original. Nunca retorna JWT, senha, e-mail de outro usuário ou papel administrativo.
- webhook: mesma assinatura HMAC, vendedor/ambiente/valor/referência conferidos;
  purchase:UUID identifica compra direta, pix:UUID identifica Pix legado.

Cliente envia só token do Brick para cartões; campos de número/CVV ficam com SDK
oficial. Não registrar payload de checkout, documento, token de cartão ou chave.
Pagamento único, uma parcela, um ano desde aprovação; sem renovação automática.
Assinaturas com renovação automática existentes continuam no checkout externo.

## Flags e pré-requisitos

BASE_PURCHASE_ENABLED=true e BASE_ACCESS_EMAIL_READY=true abrem compra direta,
desde que a chave geral BASE_BILLING_ENABLED também esteja ativa. **As novas flags
continuam ausentes/desligadas**. Não marcá-las prontas antes de envio real confirmado.

Cartão exige ainda BASE_CARD_ENABLED=true e MP_PUBLIC_KEY válida (credencial pública,
UUID da aplicação, não Access Token nem Client Secret). /status só expõe Public Key
quando essas condições são satisfeitas. Card Payment Brick usa SDK oficial v2 em
pt-BR e desmonta a instância ao sair. Falha de SDK tem mensagem e não cria pagamento.
Validar comportamento/aceitação e eventuais desafios do emissor antes de abertura.

BASE_BILLING_VALIDATION_USER_ID continua restringindo a conta de validação. Para
compra direta, o e-mail precisa corresponder à conta autorizada e exige cupom.
Esta configuração não é um lançamento comercial. Novas contas gratuitas são
independentes da assinatura e não recebem premium por metadados do usuário.

## Comprovante e recuperação

Token aleatório do comprovante fica no sessionStorage da mesma janela; banco guarda
SHA-256. Não enviá-lo em URL, analytics, logs ou suporte público. Não é token de login.
Uma resposta de criação perdida preserva pedido; consulta procura recurso canônico
por referência e nunca faz POST. Retry de criação com mesmos termos usa a mesma
chave. Resultado ambíguo exige conferência; não apagar pedido ou zerar cupom.
Se a janela/comprovante for perdida, o acesso aprovado continua vinculado ao e-mail;
use entrada/recuperação. Pedidos creating inconclusivos ainda podem exigir operador.

Limites antiabuso usam hash HMAC (segredo só servidor) de IP e e-mail, sem IP puro na
tabela. Janela de 1 hora, até 300 consultas/IP e 40 cotações/criações por e-mail.
Não é serviço antifraude completo. Planejar retenção/expurgo de hashes e registros
financeiros conforme política de privacidade e operação antes de lançamento amplo.

## E-mails

SMTP configurado e envio real confirmado são pré-requisitos. Templates versionados
em auth/templates, assuntos em subjects.json. Copiar no painel Supabase em Emails
após configurar SMTP. Remetente e domínio devem pertencer ao titular; não inventar
credenciais, contratar serviço ou usar endereço Gmail como remetente sem autorização
pelo provedor. Redirect permitido: https://basegastronomia.com.br/conta.

A confirmação do cadastro gratuito continua obrigatória quando configurada no Auth.
A compra direta só cria conta após pagamento aprovado e envia magic link. Conta já
existente mantém senha/perfil/papéis; compra não os altera. Abertura do link comprova
posse do e-mail; o comprovante de pagamento sozinho não autentica.

## Antes de abrir

Confirmar reenvio/recuperação/cadastro e acesso pós-pagamento em caixa real; conferir
webhook real, período e RLS com aluno comum; testar cartão no navegador e Pix no
celular; conferir mensagens de rejeição/estorno; confirmar regras comerciais e suporte.
Nunca simular uma aprovação em produção para apresentar o fluxo como concluído.

Conferência adicional: o Supabase tinha Site URL da home e nenhuma Redirect URL.
Adicionado e confirmado visualmente apenas https://basegastronomia.com.br/conta,
sem wildcard. Cadastro, reenvio, recuperação e magic link apontam para essa rota.
A entrega e abertura de mensagem real continuam pendentes de SMTP.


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
