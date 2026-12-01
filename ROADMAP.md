# BASE — Portal Gastronômico

**Assinatura:** Para quem quer entender a cozinha, não apenas cozinhar.

## Ambiente e continuidade

- Projeto iniciado do zero, com scaffold TanStack Start/React/TypeScript e Tailwind 4.
- Repositório: `majunoagencia-source/base`, branch `main`.
- Supabase externo: projeto `base` (`ftrooxptrpdrqkrbzels`), região São Paulo. A configuração do cliente está no repositório; o vínculo administrativo do Lovable é independente.
- Editor indicado no README: https://lovable.dev/projects/947b6d3f-8b9b-4fc7-b288-6d273a8efd3f. O acesso direto via integração não foi confirmado (404).
- Inventário observado: 11 tabelas públicas com RLS habilitada; cinco migrations registradas. Não recriar nem apagar tabelas existentes. RLS habilitada não equivale a auditoria de políticas concluída.
- Homepage editorial implementada com conteúdo demonstrativo e imagens locais. Validação de build e preview ainda pendente.

## Identidade visual aprovada

Revista gastronômica premium, brasileira, editorial e mobile-first. BASE em tipografia serifada grande e espaçada; PORTAL GASTRONÔMICO abaixo. Verde #20392E, creme #F6F2E8, terracota #AE593D, carvão #222222, dourado fosco #B69A61. Títulos serifados, texto sem serifa, fotografias grandes, composição assimétrica, divisórias finas; evitar excesso de cards arredondados e gradientes. Armazenar imagens autorizadas no projeto ou storage, com dimensões e alt text; não depender de URLs temporárias. Usar protótipo HTML aprovado como referência quando disponível.

## Fases

- [ ] **1 — Fundação visual:** substituir placeholder por homepage editorial responsiva, cabeçalho, navegação, matéria de capa, últimas matérias, receitas, colunistas, academia, biblioteca, seleção, rodapé. SEO inicial, imagens locais, estados vazios honestos. Testar Safari mobile e desktop.
- [ ] **2 — Editorial:** revisar tabelas existentes, conectar CMS de artigos, história, técnicas, ciência, entrevistas, dicionário, busca e destaques administráveis. CRUD, revisão e publicação; sanitização de conteúdo e referências.
- [ ] **3 — Receitas e membros:** receitas, ingredientes, etapas, porções escaláveis, checklist, modo cozinha, cronômetros, favoritos, coleções, listas de compras, autenticação, perfis, papéis de usuário e painel administrativo. Chefs e colunistas com revisão editorial.
- [ ] **4 — Educação e monetização:** Academia BASE, cursos/módulos/aulas/progresso, biblioteca com storage privado e licenças, assinaturas e webhooks verificados, Seleção BASE com links de afiliados identificados. Pagamentos inicialmente em teste; não ativar cobranças reais sem autorização.
- [ ] **5 — Expansão:** Laboratório BASE, enciclopédia de ingredientes, Atlas da Gastronomia Brasileira, ferramentas de ficha técnica, CMV, rendimento, hidratação, medidas e preço de venda, newsletter e revista digital.
- [ ] **6 — Comunidade e IA:** desafios, quizzes, vagas, eventos, fornecedores e assistente com fontes editoriais, limites e controle de custos. Desativado até configuração real.
- [ ] **7 — Validação:** SEO SSR, sitemap, dados estruturados, acessibilidade, segurança, LGPD, performance, backups, testes de permissões e documentação operacional.

## Critérios de entrega por fase

1. Inspecionar o código e o banco atual antes de mudanças; seguir AGENTS.md e regras de arquivos gerenciados pela Lovable. Não duplicar migrations nem alterar arquivos gerados.
2. Implementar funcionalidades reais, com dados demonstrativos explicitamente identificados; evitar botões inertes e estatísticas inventadas.
3. Testar build, lint, tipagem e testes; validar mobile. Nas mudanças de banco, testar RLS com papéis distintos e conferir advisors. Não expor secrets nem permitir autoatribuição de acesso premium/admin.
4. Fazer commits pequenos e descritivos na branch vinculada, sem force push; verificar sincronização e preview no Lovable quando acessível. Não afirmar que testes ou sincronização passaram sem evidência.
5. Atualizar este roadmap com o que foi verificado, pendências e próxima tarefa. Solicitar participação apenas para credenciais, permissões indisponíveis, custos, operações irreversíveis ou decisões comerciais.

## Próxima tarefa

Validar build, lint e preview da primeira homepage; conectar conteúdo publicado ao CMS na fase 2. Preservar o cliente Supabase e as migrations já existentes. Conferir as alterações recentes de outras sessões antes de modificar arquivos. As tabelas de receitas, cursos e outros módulos serão avaliadas e adicionadas por fase, somente quando seu modelo e políticas estiverem definidos.

## Entrega da fundação visual

- Homepage em React/TanStack com identidade aprovada, 16 imagens JPEG locais reaproveitadas do protótipo (ilustrativas, geradas por IA), navegação por seções, pesquisa de matérias e dicionário, receita de exemplo com ajuste de porções e checklist. Cursos, membros, perfis e afiliados identificados como indisponíveis, sem simulação de pagamentos ou cadastro.
- Não foram feitas alterações ao banco. Build, lint, teste no Safari e sincronização Lovable ainda não verificados.

## Implementação editorial inicial

- Rota `/admin`: autenticação Supabase, cadastro comum sem promoção automática, verificação de papéis admin/superadmin/editor, listagem e métricas reais de matérias, editor de blocos, capas locais, tags, SEO, acesso e fluxo editorial. Salva pela RPC existente `save_editorial_article`, com RLS e restrições do banco. Sem exclusão definitiva nesta versão.
- Homepage consulta explicitamente apenas artigos públicos publicados, com data válida, e renderiza conteúdo como texto React (sem HTML não sanitizado). Conteúdo inicial de demonstração preservado.
- Banco observado com 21 tabelas públicas RLS habilitadas, incluindo cursos/biblioteca/pagamentos; nenhuma conta Auth ou papel editorial na data da inspeção. Não houve DDL nesta etapa. Após criar e confirmar a conta do fundador, conceder o papel exclusivamente pelo administrador do banco, verificando a identidade da conta. Não criar promoção automática.
- Pendentes: primeiro acesso, teste real de escrita/publicação, build/lint/preview Lovable, upload de imagens, páginas individuais SSR, notas de revisão e gestão de destaques, receitas e demais módulos. A rota gerada será atualizada pelo plugin TanStack no build; não editar routeTree.gen.ts manualmente.

## Receitas inteligentes e caderno gratuito

- Catálogo demonstrativo de três receitas, ajuste de rendimento, checklist, modo cozinha com etapas e progresso, cronômetros por etapa com prazo absoluto, informação de alergênicos e notas de técnica. Imagens locais. Testes unitários de cálculo e tempo adicionados, ainda não executados.
- Rota `/membros` de cadastro/login e caderno de favoritos, usando Supabase Auth e a tabela `favorites` já existente (kind = receita, RLS por proprietário). A homepage permite salvar/remover e a rota de membros lista os favoritos. Não testado com uma conta real.
- Não foi criada tabela de receitas: instruções do projeto reservam alterações de schema à Lovable e o projeto retornou 404 à integração. O catálogo permanece demonstrativo no código. Próximo passo: configurar schema e CMS reais de receitas (ver `docs/recipes-database-plan.md`), conectar catálogo e validar acesso, além de verificar build/lint/preview. Nenhum pagamento ativado.
