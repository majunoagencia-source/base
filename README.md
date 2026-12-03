# BASE — Portal Gastronômico

Para quem quer entender a cozinha, não apenas cozinhar.

## Repositório e implantação

- Principal: https://github.com/majunoagencia-source/base, branch main.
- Domínio: https://basegastronomia.com.br, deploy via GitHub/Hostinger.
- Supabase externo: ftrooxptrpdrqkrbzels, São Paulo.
- React 19, TypeScript, TanStack Start/SSR, Tailwind 4 e Nitro.
- Bun/bun.lock do repositório preservado; não adicionar lockfiles concorrentes.

Os módulos foram consolidados a partir de blank-canvas-project-32@a626e2e em
03/12/2026 por decisão do titular. As próximas alterações pertencem a este repo.
A homepage e fotografias da edição original foram preservadas.

## Executar e validar

    bun install --frozen-lockfile
    bun run dev
    bun run typecheck
    bun run lint
    bun run test
    bun run build

O usuário autorizou ESLint, TypeScript, testes e build como verificações obrigatórias.
Oxlint, sua configuração e dependências continuam disponíveis em bun run lint:strict
como auditoria adicional opcional. Essa auditoria possui apontamentos pendentes.

## Módulos disponíveis

- /conta: cadastro, login, recuperação, atualização de senha, perfil e coleções.
- /admin: artigos e destaques; /editor-culinario: receitas e dicionário com revisão.
- /artigos/$slug; /receitas/$slug; /dicionario/$slug: leitura individual por SSR.
- /busca; /dicionario; /secao/$slug: pesquisa e catálogos editoriais.
- /cozinha/$slug: etapas, timers e checklist; /compras: listas privadas/agregadas.
- /ferramentas: oito calculadoras com persistência privada para membros.
- /academia; /cursos/$slug; /aulas/$id: cursos, aulas e progresso.
- /biblioteca: PDFs autorizados, armazenamento privado e URLs temporárias.
- /gestao: cursos, materiais e planos conforme papel; /clube: Mercado Pago em testes.
- /membros: caderno original, preservado junto das receitas da primeira edição.

## Limites e próximos passos reais

Conteúdo demonstrativo é identificado. Não foram inventados cursos, planos, perfis,
pagamentos ou métricas. Conta administrativa precisa ser atribuída por operador
após verificar a conta do titular; não há autopromoção do primeiro cadastro.

Supabase mantém as 24 tabelas com RLS e migrations já aplicadas em database/migrations.
A consolidação não reaplica esse histórico nem altera dados. Cliente público não
recebe texto premium para apenas escondê-lo; leitura privada depende da sessão/RLS.
As chaves publicáveis são públicas; secrets/service_role nunca entram no frontend.

Mercado Pago está preparado para tester designado, sem produção financeira ativa.
Credenciais e validação fim a fim continuam necessárias. Ver BILLING.md. Entrega real
de e-mail e definição de senha devem ser validadas no domínio após o deploy. Os
convites antigos expirados não voltam a funcionar com a troca do endereço do site.

Uploads editoriais gerais, comentários, player especializado, quizzes/certificados,
SEO/canonical/sitemap e módulos de expansão continuam no ROADMAP. PDFs são lidos
pelo navegador com marcador manual, sem DRM. Fotos novas foram adiadas pelo titular.

Leia AGENTS.md, ROADMAP.md, ARCHITECTURE.md, DATABASE.md, SECURITY.md e LAUNCH.md.
Commits/push são feitos no GitHub sem acionar IA da Lovable. Confirmar o deploy no
domínio é uma verificação separada do envio do código.

O painel usa a interface BASE Studio: navegação lateral, formulários organizados,
resumo editorial e busca/filtros reais. A identidade pública permanece independente.
Não há métricas de faturamento ou tráfego simuladas no painel.

A homepage inclui capa navegável de receitas, destaques laterais e faixa com fotos e
links individuais. Escargots integra a edição demonstrativa, com referência técnica
e imagem ilustrativa gerada; aguarda teste culinário antes de publicação definitiva.
