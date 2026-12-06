# Estatísticas de visitas da BASE

Instaladas em 06/12/2026. Acesse **/gestao → Visitas ao portal** ou o atalho
**Estatísticas de visitas** na navegação administrativa. Apenas admin/superadmin.

## Medidas

- Hoje, últimos 7 dias e últimos 30 dias, no fuso America/Sao_Paulo.
- Visitas: sessões com até 30 minutos entre páginas registradas do navegador.
- Navegadores estimados: identificadores distintos, não pessoas identificadas.
- Visualizações: navegações para páginas públicas permitidas; repetição técnica
  do mesmo evento é descartada pelo UUID. Recarregar a página conta novamente.
- Gráfico/tabela diária, dez páginas/cursos mais vistos e origem geral por sessão.
- A origem vem de utm_source conhecido ou do domínio do referrer. Nenhum URL de
  referência ou parâmetro de busca completo é enviado. WhatsApp pode omitir origem:
  divulgue https://basegastronomia.com.br/?utm_source=whatsapp para identificá-la.
- Uma sessão que cruza meia-noite pode aparecer em dois dias; totais por período
  contam sessões distintas, e não a soma cega dos dias.

O indicador público Realtime mede **conexões agora**, sem histórico. Ele continua
separado destas estatísticas. Últimos 30 dias não significa mês de calendário.
Não há reconstrução retroativa, identificação entre dispositivos ou prova de pessoas
únicas. Recusas, bloqueadores, robôs não detectados e fraude afetam a estimativa.
Os números não devem ser usados como prova de faturamento ou antifraude.

## Privacidade e exclusão

Coleta exige opt-in explícito. Recusar mantém o portal funcionando. O botão
Privacidade permite retirar a permissão; remove os IDs locais e interrompe novos
eventos. Não apaga retroativamente registros agregáveis já enviados. GPC/DNT são
respeitados. Se o armazenamento está bloqueado, não coletamos.

Um UUID de navegador tem validade lógica de 90 dias; sessão gira após 30 minutos
sem outra página; escolha de consentimento vale 180 dias. Não há fingerprint,
ID de conta, nome, e-mail, busca ou caminho privado no evento. O servidor usa HMAC
com chave administrativa interna para pseudonimizar os UUIDs. O IP recebido do
gateway é usado transitoriamente para limites com hashes de curta duração, sem
IP bruto nestas tabelas. Isso não elimina os logs operacionais da hospedagem.
A rotação de chave interna pode alterar a estimativa de navegadores.

Contas com papel profissional/editorial/administrativo são excluídas pelo cliente
e pelo servidor quando autenticadas. O navegador administrativo recebe exclusão
persistente, para continuar excluído após logout. No painel, o titular pode mudar
a opção **Excluir este navegador mesmo após sair da conta administrativa**.
Outro navegador anônimo não pode ser reconhecido automaticamente como o titular.

Eventos são retidos por 90 dias, mais o intervalo de limpeza diária. Job
base-analytics-retention, pg_cron, 04:15 UTC (01:15 Brasília): remove eventos antigos
e limites expirados. Limites: 120 eventos/minuto e 5.000/dia por hash de IP; redes
compartilhadas podem sofrer subcontagem. Não contratar serviço adicional: consome
os limites existentes de Database/Edge Functions do Supabase.

## Arquitetura e operação

Migration database/migrations/20261206114912_base_visit_analytics.sql aplicada.
Três tabelas com RLS: analytics_events, analytics_limits, analytics_settings.
Sem inserts diretos anon/authenticated. analytics_record: SECURITY INVOKER,
somente service_role. analytics_report: SECURITY INVOKER, papel admin/superadmin
verificado no banco e RLS; retorna agregados de períodos fechados em 1/7/30 dias.

Edge base-analytics, verify_jwt=false para ingestão anônima com chave publicável
validada no corpo da função, Origin exata, payload limitado a 2KB, schema estrito,
consentimento obrigatório, exclusão de caminhos privados, filtros de bots e limites.
Tokens autenticados são verificados via Auth e papéis consultados no banco.
A chave administrativa nunca é enviada ao navegador. Não confundir chave publicável
com segredo ou o filtro de Origin com autenticação de uma pessoa.

A coleta inicia após 800ms e somente em página visível, com deduplicação de montagens
técnicas do React. Nenhuma falha de analytics interrompe a navegação ou compra.
Em erro no relatório, mostra travessão e ação de atualizar, nunca zero fictício.

## Verificação

Testes SQL em database/tests/analytics.sql usam BEGIN/ROLLBACK: permissões anon,
membro/admin, inserção privada, replay, limite, agregação de sessões e dias zerados.
Nenhuma fixture permanece. Testes de frontend/handler cobrem consentimento,
retirada, sessão, exclusão, caminhos, origem, HMAC, falhas e estados vazios.
Conferência HTTP real recusou Origin externa e consentimento falso, e ignorou rota
privada, sem gerar visitas. Advisor após DDL manteve apenas os avisos anteriores:
senhas vazadas desprotegidas e dez políticas permissivas sobrepostas antigas.
Não considerar esses avisos resolvidos por esta entrega.

Referências: https://supabase.com/docs/guides/database/postgres/row-level-security
 e https://supabase.com/docs/guides/functions/auth .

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
