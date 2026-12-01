# base

crie um projeto em branco e te darei mais instruções, com o nome base

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/947b6d3f-8b9b-4fc7-b288-6d273a8efd3f).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```

## Supabase

O app usa o projeto `base` (`ftrooxptrpdrqkrbzels`), na região São Paulo.
O arquivo `.env` contém somente a URL e a chave publicável, que podem ser
distribuídas no navegador. Nunca adicione senhas ou chaves secretas nesse arquivo.
Para substituir a configuração localmente, use `.env.local` (ignorado pelo Git).

Use `getSupabase` de `@/lib/supabase` em eventos ou efeitos executados no navegador.
O cliente é reutilizado e mantém a sessão de autenticação no navegador.
Autenticação no servidor deverá usar um cliente por requisição; não reutilize
sessões entre usuários no SSR.

Esta configuração conecta o código ao Supabase externo. A associação administrativa
na interface do Lovable é separada. Novas tabelas precisam de RLS e políticas de
acesso antes de serem expostas ao app.
