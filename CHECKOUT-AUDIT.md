# Auditoria de cadastro, cupom e checkout — 04/12/2026

Escopo: cadastro gratuito, identificação da sessão, cupom, preço, compra anual, Pix,
cartão, confirmação canônica, entrega e dependências externas. Não é auditoria de
penetração nem validação integral de todos os módulos do portal.

| Achado                                                    | Evidência                                                                                         | Tratamento                                                                                                                                                   |
| --------------------------------------------------------- | ------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Cupom de validação esgotado para novas reservas           | BASEVALIDA98: 98%, um uso, já reservado em intenção pending de 194 centavos; restrito a uma conta | Explicar reserva/conta/validade; manter retomada e transferência explícita para Pix; não zerar contador nem iniciar cobrança duplicada                       |
| Conta nova não autorizada na validação                    | Restrição BASE_BILLING_VALIDATION_USER_ID ainda ativa                                             | /history informa elegibilidade; interface identifica e-mail conectado e explica a restrição antes da tentativa                                               |
| Preço de R$ 97 conflitava com compra reservada de R$ 1,94 | Cabeçalho do plano mantinha preço de catálogo                                                     | Compra pendente destaca snapshot; preço de catálogo sai do bloco autenticado; Pix mostra original riscado, cupom e total confirmado                          |
| Cadastro com confirmação pouco perceptível                | Pequeno status acima do formulário mantinha ação de cadastrar visível                             | Painel destacado com foco, destinatário, Spam, reenvio limitado e retorno ao login; formulário sai após aceite do cadastro                                   |
| Sessão não se identificava no menu                        | Ícone estático de conta na home e cabeçalho                                                       | Saudação e Meu espaço; nome exibido é somente apresentação, nunca autorização                                                                                |
| Inglês nos e-mails e envio inadequado para lançamento     | SMTP próprio desligado; painel exige custom SMTP para editar assunto/corpo                        | Quatro templates BASE em português preparados em auth/templates; não publicados nem considerados entregues                                                   |
| Cadastro exigido antes da compra                          | APIs antigas exigem JWT e e-mail confirmado                                                       | Novo checkout de compra primeiro, fechado por flags até validação de e-mail; mantém conta gratuita independente                                              |
| Cartão não era transparente                               | Assinatura recorrente usa checkout hospedado                                                      | Integração Card Payment Brick e Payments API preparada para compra anual única; depende de Public Key e validação. Legado continua identificado como externo |
| Nenhuma venda aprovada comprovada                         | Sem Pix/compra direta real, tentativa recorrente pendente                                         | E2E financeiro e entrega real continuam pendentes; testes não substituem transação real                                                                      |

## Novo fluxo implementado, ainda fechado

Dados e confirmação do e-mail → cotação no servidor → Pix ou cartão em uma parcela
na BASE → pagamento canônico aprovado → criar conta sem senha e sem confirmar
artificialmente o e-mail, ou vincular conta existente → registrar 12 meses → enviar
link de acesso. A conta é autenticada pelo e-mail, não pelo comprovante da compra.
O comprador pode criar conta gratuita separadamente, sem cobrança.

O comprovante tem token aleatório de 256 bits, só permite consultar o próprio pedido
ou solicitar seu link de acesso; banco guarda hash, nunca token puro. CPF e card token
não são persistidos. Criação de conta é posterior à aprovação conferida; URLs e
resposta do frontend não concedem acesso. Serviço não retorna sessão Auth ao comprador.

RLS/privacidade: checkout_orders e checkout_rate_limits privadas para service_role;
lookup pontual de e-mail em Auth é SECURITY DEFINER com search_path vazio e EXECUTE
revogado de public/anon/authenticated. Demais RPCs são SECURITY INVOKER. Limite por IP
pseudonimizado e por e-mail, chave HMAC no servidor; reenvio de acesso limitado a 60s.
Limitação depende de cf-connecting-ip fornecido pelo gateway, falha fechada sem ele.
Antes de outro gateway, revisar a origem confiável desse cabeçalho.

Migration 20261204220051 aplicada. Testes SQL com rollback para snapshot, consumo
único de cupom, compra sem usuário, destinatário correto, duplicata entre modalidades,
período pago, replay, estorno, reenvio e permissões. Nenhuma fixture permaneceu.
Regressões SQL de cupons e Pix anteriores também passaram.

## Pendências externas reais

1. Escolher/configurar SMTP e remetente autorizado. O serviço padrão do Supabase é
   limitado a testes/e-mails autorizados, sem garantia para público geral.
2. Publicar os templates em português após desbloquear a edição no painel.
3. Confirmar na caixa real: cadastro, recuperação e link de acesso pós-pagamento.
4. Credencial pública do Mercado Pago: acesso ao painel de produção pediu QR de
   verificação de identidade. Nenhuma chave privada foi lida ou modificada nesta auditoria.
5. Ativar flags da compra direta apenas depois de verificar SMTP, credencial pública e
   fluxo restrito. Não remover restrição comercial de validação automaticamente.
6. Fazer compra real pelo titular, conferir webhook, período e acesso de aluno comum.

Supabase: checks completos de segurança/performance/saúde consultados. Permanece
proteção contra senhas vazadas desligada e 10 ocorrências de políticas permissivas
sobrepostas (performance). Não declarar auditoria integral limpa.

Fontes oficiais: [SMTP Supabase](https://supabase.com/docs/guides/auth/auth-smtp),
[templates](https://supabase.com/docs/guides/auth/auth-email-templates),
[Card Payment](https://www.mercadopago.com.br/developers/pt/docs/checkout-bricks/card-payment-brick/default-rendering),
[envio de cartão](https://www.mercadopago.com.br/developers/pt/docs/checkout-bricks/card-payment-brick/payment-submission).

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
