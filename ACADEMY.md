# Academia BASE — operação e continuidade

Entrega 0.13, 03/12/2026. Cursos dentro da BASE, sem dependência da Hotmart.

## Publicar um curso

1. Acesse /gestao com sua conta administrativa. Crie/salve o curso e selecione-o.
2. Cadastre os módulos; salve cada aula e selecione-a para abrir seu estúdio.
3. Envie vídeo MP4/WebM de até 50 MB e PDFs até 20 MB, informando autoria/autorização.
   O último vídeo enviado será usado na aula. Arquivos ficam em armazenamento privado.
4. Alternativamente informe URL HTTPS MP4/WebM, YouTube ou Vimeo compatível. Links
   externos não recebem a proteção do Storage BASE; configure a privacidade no provedor.
5. Confira título, ordem, texto, acesso e publicação de curso/aula. Rascunhos não ficam
   disponíveis aos alunos. Publique antes de compartilhar o link do curso no WhatsApp.

O player nativo oferece controles, velocidade, avanço/retorno de 10 segundos e retomada
na conta. Embeds têm controles do provedor e conclusão manual; não simulamos posição
de reprodução de iframe. URLs assinadas expiram e podem ser renovadas. Não há DRM,
transcodificação, streaming adaptativo nem upload retomável de arquivos grandes.
Vídeos maiores exigirão hospedagem especializada/configuração posterior.

## Alunos e comentários

A conta reúne cursos com atividade e certificados reais. O aluno marca aulas concluídas,
consulta materiais e comenta. Comentários entram pendentes; gestor/professor aprova ou
oculta no estúdio da aula. Respostas do gestor são publicadas. Há limite de cinco novos
comentários por minuto no servidor. Não há chat em tempo real ou matrícula individual
por compra: acesso segue o nível público/membro/premium existente.

## Certificados

No estúdio, configure emissão, carga horária real, emissor, responsável, tema, declaração
e opcionalmente fundo PNG/JPEG horizontal até 2 MB. Placeholders: {nome}, {curso}, {horas}.
A prévia não emite um certificado. Após concluir todas as aulas publicadas, o aluno
confere seu nome e solicita emissão; o servidor verifica o progresso e o acesso.
A conclusão é declarada, sem avaliação ou comprovação integral de vídeo assistido.

Uma emissão por aluno/curso, com registro imutável do modelo. Download PDF A4 horizontal
e impressão/salvar PDF disponíveis em /certificados/ID. Caracteres não suportados pelas
fontes do PDF podem exigir impressão pelo navegador. Textos de declaração excessivos
precisam ser reduzidos. A verificação pública /verificar/ID não revela e-mail, usuário
ou nome, salvo consentimento explícito para nome. URLs usam UUID opaco e noindex.
Responsáveis podem revogar. Correção/reemissão e assinatura digital criptográfica ainda
não implementadas; a identificação do responsável é textual. Certificado de curso livre,
sem alegação de diploma oficial. Compartilhar abre o WhatsApp; nunca envia sozinho.

## Professores

A pessoa cria uma conta BASE e confirma o e-mail. O administrador localiza esse e-mail
no gerenciador de professores de /gestao e concede o papel professor. Não é uma conta
administrativa: só gerencia cursos atribuídos a ela. Administrador escolhe o professor
no curso. Remover o papel bloqueia gestão mesmo se a atribuição permanecer. Papéis
são independentes da assinatura. Não existe promoção administrativa pelo próprio usuário.

## Segurança e validação

Migrations em database/migrations, sem editar supabase/migrations gerenciado. Bucket
base-classroom privado, metadados e políticas por curso/aula. URLs temporárias, checagem
de cabeçalho/tipo/tamanho no cliente e limites no Storage; isso não é antivírus. Nenhuma
service role no frontend. Certificados só por RPC, emissão idempotente, revogação com log.

Testes: suíte frontend, TypeScript, ESLint, build; SQL academy-studio.sql e regressão
learning-billing.sql com rollback. Prévia visual isolada com dados claramente fictícios
fora do repositório, desktop e 390 px sem overflow; PDF renderizado e inspecionado.
Não equivale a teste no Safari físico nem a um upload de conteúdo real pelo titular.
Banco verificado com zero cursos/arquivos/certificados de teste persistidos.

Pendentes: primeiro cadastro/upload real e teste autenticado com aluno/professor reais;
conteúdo e direitos do titular; hospedagem de vídeos longos; avaliações; reemissão;
mercado pago teste/E2E; acessibilidade e Safari físico mais amplos. Aviso de segurança
preexistente: proteção contra senhas vazadas desativada (ver SECURITY.md).


## Curso demonstrativo na home — 04/12/2026

A pedido explícito do titular, cadastrado no CMS o curso público demonstrativo
Gastronomia funcional com chef Max Cerqueira, slug
gastronomia-funcional-chef-max-cerqueira. Descrição identifica apresentação, aulas
e materiais em preparação e ausência de certificado. Sem módulos, videoaulas,
progresso ou certificados fictícios. Registro editável em /gestao.

Home consulta courseCatalog por SSR e destaca até três cursos publicados, com
link real, descrição e imagem ilustrativa existente. Catálogo indisponível tem
aviso; sem cursos mantém temas planejados. Despublicar remove o destaque na próxima
consulta. Página /cursos/gastronomia-funcional-chef-max-cerqueira HTTP 200, título
e identificação demonstrativa confirmados. Schema, RLS e pagamentos não alterados.

Validação: 141 testes/25 arquivos, TypeScript, ESLint e build aprovados.
Deploy d351393 confirmado: homepage HTTP 200 com título do curso, descrição
demonstrativa e link direto; Academia e página individual também HTTP 200.


## Compra e entrega — 04/12/2026

Diagnóstico real: tentativa de R$ 1,94 ficou creating, sem provider_subscription_id
ou checkout_url. Logs confirmaram /checkout 502 seguido por 429 após repetição.
Não atribuir o erro ao login nem afirmar ausência de assinatura no provedor sem
consulta canônica. Reserva e uso do cupom permanecem preservados.

Implementados: entrar/criar conta com retorno permitido apenas a /clube; painel
Minha assinatura no espaço do membro; back_url /clube?retorno=pagamento. Retorno
consulta subscriptions do dono por até 60s e só redireciona a /conta com status
active e período pago futuro. URL de retorno não concede premium. Cursos premium
publicados aparecem no espaço do assinante sem exigir progresso anterior. RLS
continua protegendo aulas/arquivos; apresentação demonstrativa atual é pública.

Gestão inclui Verificar tentativa de assinatura: apenas admin/superadmin, origem
exata, throttle 30s, busca completa limitada a 1000 assinaturas do vendedor. Exige
referência exata e valida termos canônicos antes de recuperar link existente; não
cria assinatura ou cobrança, não libera reserva se não encontrar, não decrementa
uso do cupom. Resultado vazio/parcial/ambíguo não autoriza nova compra automática.

Botão informa preparação e erros recebem foco para não parecerem sem efeito.
Para E2E da entrega, usar conta comum e conteúdo premium de demonstração: conta
administrativa e curso público não provam restrição de assinante. Nenhum pagamento
confirmado nesta etapa. Próximo: inspecionar tentativa no provedor pela gestão,
resolver causa comprovada e só então devolver o checkout ao titular.


## Conteúdo restrito para validar entrega — 04/12/2026

A apresentação Gastronomia funcional com chef Max Cerqueira agora possui um módulo
e uma aula textual explicitamente chamada Validação de acesso — aula demonstrativa.
Curso premium, aula publicada sem free_preview; descrição atualizada. Não há vídeo,
material ou certificado. É conteúdo temporário de validação, não curso completo.

Teste transacional no banco real usando essa aula: membro gratuito não leu; fixture
com período pago ativo leu. Usuário e assinatura de fixture integralmente revertidos.
Nenhuma chamada financeira no teste. Pagamento/webhook reais continuam pendentes.
Solicitado ao titular outro e-mail para testar como aluno sem poderes administrativos.


## Caminho visível do curso à compra — 04/12/2026

Auditoria confirmou /academia, alias /secao/academia e página do curso HTTP 200.
Faltava CTA de compra na página do curso e a retomada ficava abaixo do formulário
de cupom. Home agora destaca o primeiro curso publicado antes da capa de receitas;
página do curso inclui Assinar o Clube e acessar este curso, aulas e Meu espaço.
Menu compartilhado ganhou Clube / Assinatura no desktop e mobile.

Clube prioriza intenção pending com preço do snapshot e botão Continuar pagamento
no Mercado Pago. Não exige reaplicar cupom com reserva consumida. Formulário de
nova compra fica oculto para plano com tentativa aberta, e falha de consulta deixa
mensagem explícita. Estado sem pagamento foi renomeado para não contradizer a
existência de checkout pendente. Nenhuma mudança de preço, permissão ou cobrança.

Validação: 152 testes/27 arquivos, TypeScript, ESLint e build aprovados.
