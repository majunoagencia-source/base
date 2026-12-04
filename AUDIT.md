# Auditoria de navegação e conteúdo — BASE

Data: 04/12/2026. Escopo: site público, código dos controles e inventário agregado
do Supabase. Não foram criados conteúdos, contas, cobranças ou certificados.

## Resultado

A aparência transmite um portal mais preenchido do que o catálogo real. As principais
entradas da home eram âncoras de uma página de apresentação; módulos reais estavam
no rodapé. Não era correto interpretar HTTP 200 como funcionalidade completa.

Varredura antes das correções: 47 URLs descobertas a partir da home, nenhuma resposta
4xx/5xx entre elas, nenhuma âncora sem ID encontrado e 22 imagens locais acessíveis.
Isso comprova destinos HTTP e arquivos, não todas as ações autenticadas. Relatório
bruto: docs/audits/navigation-2026-12-04-before.json.

Navegador confirmou: Academia no menu antigo só rolava para #academia; o catálogo
real /academia estava vazio. Contador Presence sincronizou com uma conexão real.

## Defeitos e ambiguidades corrigidos

| Encontrado | Correção |
|---|---|
| Menu da home só percorria trechos da apresentação | Entradas levam a receitas, seções, dicionário, academia, biblioteca, ferramentas e clube reais |
| Lupa da home filtrava apenas três resumos | Acesso à busca global /busca |
| CTA Academia levava ao trecho Clube | Agora abre /academia |
| Academia/biblioteca/clube ainda classificados como futuros no rodapé | Grupo de módulos existentes; laboratório/seleção permanecem explicitamente em preparação |
| Resumos de um parágrafo anunciados como matérias de 4–6 minutos | Ler resumo, sem tempo fictício; link para seção correspondente |
| Vitrines ilustrativas pareciam catálogos preenchidos | Sinalização de preparação e retirada de Seleção/Chefs do menu de módulos disponíveis |
| Conta só oferecia atalho editorial | Atalhos para receitas/dicionário e cursos/acervo conforme papel existente |
| Lista de compras perdia a receita publicada ao montar | Efeito passa o catálogo atual ao parser/agregador; regressão com receita fora das demos |
| Busca exigia Enter sem botão visível ou mensagem de zero resultados | Botão Buscar, instrução explícita e estado sem resultados |

## O que falta preencher — consulta real ao banco

Todos os valores abaixo eram zero na consulta de 04/12/2026:

| Área | Banco | Onde preencher / dependência |
|---|---|---|
| Artigos | 0 no total e 0 publicados públicos | /admin: títulos, texto, autoria, categoria, referências, SEO, revisão/publicação |
| Receitas | 0 publicadas; catálogo culinário total 0 | /editor-culinario: ingredientes, quantidades, etapas, tempos, alergênicos, fontes e validação em cozinha |
| Dicionário | 0 termos publicados no CMS | /editor-culinario: definições, aplicações e referências |
| Cursos | 0 cursos, 0 aulas, 0 arquivos | /gestao: curso → módulo → aula → vídeo/PDF; professor e certificado |
| Biblioteca | 0 materiais publicados | /gestao: PDFs autorizados, autoria, licença, descrição e acesso |
| Assinaturas | 0 planos ativos | /gestao: decisão comercial sobre preços/benefícios; credenciais e E2E Mercado Pago pendentes |

As receitas/artigos/termos exibidos hoje vêm principalmente de módulos locais de
demonstração. Não foram convertidos em publicações reais silenciosamente.

## O que exige desenvolvimento, além de conteúdo

- Perfis públicos completos de chefs, diretório e entrevistas individuais ainda não
  estão entregues como sistema profissional completo. Retratos da home são ilustrativos.
- Seleção/afiliados, newsletter, atlas, enciclopédia de ingredientes, comunidade e
  BASE AI não são módulos operacionais completos; não tratar como preenchimento simples.
- Gestão visual integral da homepage, upload editorial de capas próprias, editor rico
  completo e calendário editorial avançado ainda exigem evolução. Destaques de artigos
  existem, mas a home ainda contém blocos de apresentação definidos no código.
- Avaliações de cursos e correção/reemissão de certificados pendentes; conclusão
  atual é declarada, sem comprovação integral de vídeo assistido. Ver ACADEMY.md.
- Checkout real bloqueado. Nunca conceder premium por frontend ou ativar cobrança
  sem credenciais, webhooks, testes e autorização. Ver BILLING.md.
- Políticas institucionais/LGPD, contato comercial, auditoria de segurança mais ampla,
  Safari físico e experiência autenticada com conteúdo real ainda pendentes.

## Validação de ações

Navegador local: menu Academia abriu /academia; lupa abriu /busca; resultado de busca
abriu receita; porções 4→5 atualizaram o link da lista; lista mostrou 30 escargots,
150 g manteiga, 25 g salsa; calculadora 650 g água / 1000 g farinha retornou 65%.
Não enviamos formulário de cadastro, recuperação, cobrança ou comentário real.

Limite: sem sessão administrativa do titular disponível para percorrer gravações
autenticadas. Não declarar upload, publicação, emissão ou pagamento reais validados
com base na auditoria pública. Testes transacionais anteriores e unitários são
evidência separada, não substituem esses percursos.

## Ordem recomendada

1. Publicar um pequeno conjunto editorial revisado: receitas testadas, artigos e termos.
2. Cadastrar um curso real e material autorizado; testar administrador, professor e aluno.
3. Configurar planos e Mercado Pago em teste antes de abrir assinaturas.
4. Substituir gradualmente vitrines de apresentação por conteúdo publicado e módulos
   operacionais. Evitar aumentar o número de seções vazias no menu.


Validação 0.16: 121 testes/24 arquivos, TypeScript, ESLint e build aprovados.
Varredura local após correções: 44 URLs alcançáveis, sem falhas HTTP ou âncoras
inexistentes; 22 imagens verificadas. Navegador a 390 px sem overflow da página;
menu abriu Academia, busca explícita por escargots retornou um resultado.


Deploy 0.16 confirmado no domínio após 47cadca: home com menu real e CTA Academia,
44 URLs alcançáveis rechecadas sem falhas HTTP/âncoras; 22 imagens acessíveis.
Navegador publicado confirmou menu Academia → /academia e busca por escargots
com um resultado. Evidência: docs/audits/navigation-2026-12-04-after.json.
Os catálogos vazios permanecem identificados; não foram preenchidos com simulações.


## Auditoria de cadastro e compra — 04/12/2026

Leia CHECKOUT-AUDIT.md e CHECKOUT.md antes de alterar pagamentos ou estimar prontidão.
Corrigidos feedback de cadastro, saudação, elegibilidade da conta, erros de cupom e
hierarquia de preço/layout. Compra antes da conta e Card Payment Brick preparados
com migration 20261204220051; criação direta e cartão permanecem fechados até SMTP,
Public Key e testes reais. Templates em português em auth/templates ainda não
publicados: painel Supabase exige SMTP próprio. Não declarar entrega financeira E2E.
