# Modelo proposto — receitas BASE

A implementação atual usa três receitas demonstrativas no frontend. Solicitar à Lovable a criação do schema (não é migration aplicada) para o Supabase externo `ftrooxptrpdrqkrbzels`.

- `recipes`: id UUID, slug único estável, título, descrição, autor (FK auth.users), categoria, dificuldade, status draft/review/published, published_at, acesso público/premium, rendimento positivo, unidade do rendimento, tempos separados, imagem (chave de storage), alergênicos, notas de técnica, timestamps.
- `recipe_ingredients`: id UUID, recipe_id FK, ordem única por receita, grupo, nome, quantidade decimal nullable, unidade, regra de escalonamento (linear ou a gosto), notas.
- `recipe_steps`: id UUID, recipe_id FK, ordem única, título, descrição, cronômetro opcional em segundos não negativos, imagem opcional.
- Reutilizar `favorites` com kind `receita`; slug estável. Indexar FKs e filtro de publicação. RLS em todas as tabelas: leitura pública somente de receitas publicadas de acesso público com data válida, filhos só quando pai visível; admin/editor podem gerenciar conforme papéis existentes. Não conceder escrita a anon. Premium somente após validar entitlement real. Usar transação/RPC security invoker para salvar pai e filhos atomicamente. Verificar restrições, grants e políticas via teste com anon, membro e editor. Não armazenar chave secreta no cliente.
- CMS: cadastrar, editar, publicar/despublicar, ordenar ingredientes/etapas, upload autorizado de capa e fotos, validação de unidades e quantidades, prévia, filtro e busca. Preservar a interface atual e substituir os dados demonstrativos por consulta ao banco quando disponível. Não mostrar receita como publicada sem retorno positivo do banco.
