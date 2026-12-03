> Atualização 03/12/2026: por decisão explícita do titular, o repositório principal
> passou a ser **majunoagencia-source/base**, branch **main**, publicado em
> https://basegastronomia.com.br. As referências abaixo a blank-canvas-project-32
> documentam a origem/histórico dos módulos importados, não o destino dos próximos commits.
> Não criar outro projeto nem reaplicar migrations já presentes no Supabase.

# Preparação do lançamento

Atualizado em 03/12/2026. Domínio pretendido pelo titular:
https://basegastronomia.com.br. O titular confirmou o registro. HTTPS e /conta
foram verificados no domínio após a consolidação; não usar www como principal sem
verificar seu redirecionamento.

## Sequência operacional

1. Confirmar registro e empresa que gerencia DNS. No painel de publicação da Lovable,
   adicionar o domínio e usar exatamente os registros DNS fornecidos ali. Não inventar
   IP ou CNAME. Adicionar também basegastronomia.com.br e definir redirecionamento
   permanente para o endereço principal, sem loops. Aguardar emissão do certificado.
2. Verificar página inicial e rotas internas diretamente por HTTPS, inclusive em
   janela anônima. Confirmar a versão publicada; SHA sincronizado no editor não
   comprova implantação no domínio. Auditar SSR, canonical e sitemap antes da indexação.
3. No Supabase Auth do projeto ftrooxptrpdrqkrbzels, definir Site URL para o endereço
   principal verificado e revisar a lista explícita de redirects. Sem wildcard amplo.
   Recuperação atual segue Site URL, sem aceitar destino arbitrário do navegador.
4. Validar envio de confirmação e recuperação com uma conta real do titular. O evento
   PASSWORD_RECOVERY é capturado pelo provider global e oferece acesso a /conta mesmo
   quando o link abre a home. O formulário exige confirmação da senha. O aviso é
   transitório na sessão do app; depois de recarregar, uma sessão válida ainda pode
   trocar senha em Minha conta. Link expirado exige nova solicitação.
5. Após cadastro e confirmação, o operador autorizado deve conferir e-mail e UUID
   com o titular antes de atribuir o papel administrativo. Nunca promover o primeiro
   cadastro automaticamente. Verificar acesso do administrador e negação a membro comum.
6. Configurar somente secrets de teste Mercado Pago no painel seguro conforme BILLING.md.
   BASE_SITE_URL deve corresponder ao domínio HTTPS verificado. Validar comprador e
   vendedor de teste, pagamento aprovado, webhook, repetição, rejeição e cancelamento.
   Não habilitar cobranças reais com base apenas no retorno do checkout.
7. Concluir políticas e contato reais, conteúdo autorizado, testes de celular/Safari,
   acessibilidade, recuperação de backup e monitoramento antes do lançamento pago.

## Estado confirmado nesta etapa

- Consulta real ao banco em 03/12/2026: zero cadastros e zero atribuições admin/superadmin.
- Fluxos de recuperação e troca de sessão corrigidos e cobertos por testes controlados.
- Nenhuma conta criada, credencial configurada, alteração de DNS ou cobrança realizada.
- Testes controlados não comprovam entrega de e-mail, DNS ou integração financeira real.

Referências de autenticação: https://supabase.com/docs/reference/javascript/auth-onauthstatechange
e https://supabase.com/docs/reference/javascript/auth-resetpasswordforemail.


## Publicação confirmada — consolidação 0.10

Código 69f724a enviado a majunoagencia-source/base, main, e implantação pública
confirmada em 03/12/2026: /conta mudou de HTTP 404 para 200, título Conta — BASE.
Navegador no domínio confirmou formulário funcional e opção Recuperar acesso.
Uma solicitação real de recuperação para o titular foi aceita pelo serviço e a UI
exibiu o aviso de instruções por e-mail. Não comprova recebimento na caixa postal
nem conclusão da senha. Não repetir envios sem necessidade; usar só o link novo.
A atribuição administrativa continua pendente da verificação da conta.
