# Lançamento da BASE — estado operacional

Atualizado em 04/12/2026. Repositório majunoagencia-source/base, branch main.
Domínio principal https://basegastronomia.com.br; hospedagem Hostinger com deploy
a partir do GitHub. Não usar IA Lovable, não criar outro projeto/repositório/banco.

## Confirmado

- HTTPS e rotas internas publicados no domínio. Cada novo push exige conferência
  separada da implantação; o SHA no GitHub não comprova publicação.
- Titular confirmou definição de senha; conta confirmada e papel administrativo
  verificados na entrega anterior. Não reaplicar atribuições nem enviar convites antigos.
- Academia interna e contador Presence publicados. Testes e limites em ACADEMY.md
  e ROADMAP.md. Não há cursos reais cadastrados na última consulta documentada.
- Supabase externo ftrooxptrpdrqkrbzels, migrations em database/migrations. Não
  reaplicar histórico ou alterar supabase/migrations gerenciado.

## Antes de abrir assinaturas

1. Cadastrar conteúdo autorizado e um curso real; validar upload, aula, progresso,
   comentários e certificado com aluno e professor reais. A prova automatizada usa
   fixtures revertidas e não substitui esse percurso.
2. Configurar somente credenciais TESTE Mercado Pago em ambiente seguro conforme
   BILLING.md. BASE_SITE_URL deve ser o domínio principal. Validar aprovação, recusa,
   webhook autenticado, repetição/idempotência, renovação e cancelamento. Não pedir
   secrets no chat nem ativar cobranças reais antes de validação/autorização.
3. Conferir Site URL e redirects explícitos no Auth; confirmar recuperação com link
   novo quando necessário. Não reutilizar otp_expired nem configurar wildcards amplos.
4. Completar políticas, contato e informações comerciais reais; revisão LGPD,
   segurança, backups/restauração, monitoramento, acessibilidade e Safari físico.
5. Conferir canonical, robots e sitemap publicados, conteúdo SSR sem JS e códigos
   HTTP. Configurar Search Console com a conta do titular quando disponível; não
   declarar indexação ou resultado de busca garantido. Não indexar aulas, certificados,
   contas, gestão, buscas ou seções futuras.

## Pendências de infraestrutura

Credenciais Mercado Pago; hospedagem de vídeos maiores que 50 MB; proteção contra
senhas vazadas (aviso preexistente Supabase); políticas permissivas duplicadas antigas;
www/redirecionamentos ainda exigem verificação específica. Consultar SECURITY.md.

Complemento 0.15: www respondeu HTTP 200 sem redirecionamento na auditoria.
Servidor agora prevê 308 de GET/HEAD do alias conhecido para domínio principal,
preservando caminho/query. Outros hosts e métodos não são redirecionados; conferir
na hospedagem após push, pois proxies podem alterar o host visto pelo servidor.


Deploy 0.15 confirmado em 04/12/2026: sitemap XML 200 com 12 URLs públicas;
receita SSR com canonical sem query e origem França; 404 com noindex sem canonical;
gestão com noindex. Alias www retornou 308 para domínio principal preservando
/conta e query após os commits f8ef326/e2b0dac/5cf5379. Home e conta no domínio
principal mantêm 200, sem loop. robots anuncia sitemap. Não equivale a indexação
Google ou validação de Search Console. Suite final 118 testes, tipos/lint/build aprovados.
