# Auditoria e nova identidade editorial — 06/12/2026

## Evidências iniciais

Banco consultado: zero artigos publicados, zero registros de receitas no CMS,
um curso publicado. A home tinha layout e identidade próprios, diferentes do
cabeçalho das seções; cursos ficavam em um destaque único, sem vitrine. História
usava lista textual sem fotografias. Loja e perfis eram apenas intenções editoriais,
sem cadastro próprio. Isso explicava a sensação de espaços vazios e falta de unidade.

## Correções entregues

Nova direção autorizada pelo titular substitui a prioridade da paleta verde/creme:
coral vivo, amarelo, pêssego e berinjela, com tipografia DM Sans, fotos grandes,
contraste e alternância de superfícies. Cabeçalho/rodapé comuns, nova capa, faixas
horizontais com scroll-snap, setas e navegação por teclado. Capa automática em 6,5s
com pausa explícita, pausa no foco/hover, suspensão em aba oculta e respeito a
prefers-reduced-motion. Sem autoplay de vídeo.

Home tem três slides de apresentação, seis cards demonstrativos de cursos, receitas,
revista, profissionais, produtos e convite ao Clube. Avaliações não foram inventadas:
cards dizem Sem avaliações. Preços e horas dos exemplos dizem ilustrativos. Cursos
reais continuam em courses/course_modules/lessons; a vitrine não cria matrículas,
aulas, certificados ou direitos premium. Os destinos vazios abrem prévia real em
dialog, não um botão de compra inoperante. Não transformar card de demonstração
em oferta comercial apenas removendo o aviso; publique programa/aulas primeiro.

História, Ciência, Técnicas, Receitas e entrevistas ganharam capa e composição de
revista. Seção sem conteúdo explica seu estado e oferece um caminho real. Corrigida
seleção de artigos: usa conteúdo publicado da categoria ou a apresentação local
correspondente, em vez de testar apenas se havia qualquer artigo em outra categoria.
A ordem de artigos em homepage_slots continua priorizada na revista da home.

/selecao: vitrine afiliada com aviso de comissão. Produtos reais abrem apenas HTTPS
Mercado Livre/meli.la, com rel=sponsored/noopener/noreferrer. Produtos ilustrativos
não oferecem compra. /profissionais e /profissionais/:slug apresentam biografia,
profissão, localização e link interno relacionado. Demonstrações têm noindex, sem
selo verificado ou credenciais fictícias. Perfil editorial não concede papel Auth.

## Gerenciamento

Em /gestao#home-e-vitrine: paleta da home (três opções), chamadas, títulos,
visibilidade das faixas, autoplay, slides, cards de curso, produtos e perfis.
Cada item tem ordem, imagem da galeria ou upload próprio, conteúdo, slug,
destino, rascunho/publicado e marca de demonstração. Para retirar, despublique.
As três paletas personalizam a home; páginas internas seguem a identidade comum.

Somente admin/superadmin alteram as duas novas tabelas com RLS. SELECT público
somente de itens publicados; rascunhos restritos. Não há service_role no frontend.
Imagens públicas no bucket base-media existente, JPEG/PNG/WebP até 5 MB via painel,
assinatura de arquivo conferida, nomes aleatórios, sem SVG/HTML. Arquivo enviado
fica público; usar exclusivamente fotografia autorizada. Upload substituído ainda
não possui limpeza automática de órfãos.

Migration 20261206120812_base_portal_showcase aplicada. Dados demonstrativos foram
explicitamente pedidos pelo titular e ficam separados do LMS. Testes SQL com
BEGIN/ROLLBACK: anon não vê rascunhos, membro não publica nem muda identidade,
admin edita, links inseguros rejeitados. Analytics passou a aceitar as novas
rotas públicas, mantendo consentimento e exclusões; base-analytics v2 publicada.

## Pendências reais identificadas

- Conteúdo, aulas e perfis reais precisam ser publicados; 6 cards não são 6 cursos
  prontos para venda. A inscrição atual continua sendo Clube BASE, não checkout
  individual por preço do card.
- Produtos reais exigem seleção editorial e links do titular. Não há comparação
  de lojas, preço em tempo real, avaliações de clientes ou medição de cliques de
  afiliados nesta entrega. Não apresentar estatísticas inexistentes.
- Perfis ainda não estão ligados automaticamente à conta/autoria das publicações;
  verificação de identidade não foi implementada. Não oferecer selo decorativo.
- Ajustes editoriais novos ainda não têm histórico próprio de versões/auditoria.
- Biblioteca, área de conta e checkout preservam fluxos existentes; esta mudança
  não equivale a auditoria financeira ou teste de todos os módulos em produção.
- Advisor mantém avisos anteriores: proteção de senhas vazadas desativada e dez
  políticas permissivas sobrepostas antigas. Novas tabelas sem alertas adicionais.
- Safari/iPhone físico, revisão AA completa e desempenho com muitas mídias próprias
  precisam de conferência específica. Não afirmar que foram testados sem evidência.

Validação técnica: 218 testes/37 arquivos, TypeScript, ESLint e build aprovados.
Deno analytics aprovado; SQL de permissões executado com rollback. Ainda falta
conferência visual do deploy no domínio antes de declarar publicação concluída.


## Validação pública da nova identidade — 06/12/2026

Confirmados no domínio: capa coral, fotografias, seis cards demonstrativos,
pausa e avanço manual de slides, navegação lateral de cursos, prévia em dialog,
loja identificada e página de perfil demonstrativo. /gestao carregou a curadoria
com dados reais; salvar identidade e salvar card existente retornaram sucesso,
preservando seus valores. Não foram criadas ofertas ou credenciais fictícias.

Revisão visual identificou legenda com contraste insuficiente na foto da capa e
espaço excessivo em coleções curtas: corrigidos cor da legenda e preenchimento
de faixas com 1/2/3 cards, além de grade de duas matérias. Desktop conferido;
tentativa de viewport mobile falhou por timeout, e dimensão padrão foi restaurada.
Não declarar Safari/iPhone ou mobile validados. Após ajustes, 218 testes, tipos,
lint e build novamente aprovados.

Publicação final confirmada por HTTP no domínio: resposta 200, seis cards de
curso e marcação do ajuste de largura presentes no HTML entregue por SSR.
Commit de interface 9b72802 enviado à main. Configurações e card demonstrativo
foram salvos pelo painel com retorno de sucesso, preservando seus dados.
