import { images } from "./images";
import type { Article } from "./types";

const AUTHOR = "Redação BASE";

export const articles: Array<Article> = [
  {
    slug: "a-panela-de-barro-e-o-tempo",
    section: "historia",
    kicker: "Matéria de capa",
    title: "A panela de barro e o tempo: o que a moqueca ensina sobre a cozinha brasileira",
    dek: "Entre o litoral capixaba e o Recôncavo baiano, um mesmo nome abriga duas maneiras de pensar o fogo, a gordura e a paciência. Um ensaio sobre o que está por trás do cozido.",
    author: AUTHOR,
    readingMinutes: 9,
    publishedLabel: "Edição de apresentação",
    image: images.capa,
    tags: ["moqueca", "história", "panela de barro", "Bahia", "Espírito Santo", "dendê"],
    body: [
      {
        type: "p",
        text: "Poucas preparações brasileiras carregam tanta discussão quanto a moqueca. Pergunte a alguém de Vitória e a alguém de Salvador qual é a verdadeira, e a conversa raramente termina antes da sobremesa. A disputa, no entanto, esconde uma pergunta mais interessante: o que um mesmo nome revela sobre as escolhas técnicas de cada território?",
      },
      { type: "h2", text: "Um nome antigo para uma ideia simples" },
      {
        type: "p",
        text: "A palavra costuma ser associada a uma origem indígena ligada ao ato de envolver alimentos em folhas e assá-los lentamente sobre brasas. Os registros etimológicos variam, e convém tratá-los com cautela, mas a ideia central permanece reconhecível: cozinhar o peixe com calor brando, protegido, sem pressa. A panela substituiu a folha; o princípio continuou.",
      },
      {
        type: "p",
        text: "Essa continuidade é o que torna a moqueca um bom ponto de partida para entender a cozinha brasileira. Ela não nasce de uma receita fixa, mas de um método que absorveu ingredientes à medida que diferentes povos se encontraram no litoral: técnicas indígenas, o azeite de dendê e o leite de coco associados à presença africana, a cebola e o tomate de circulação europeia.",
      },
      { type: "h2", text: "Duas gorduras, duas lógicas" },
      {
        type: "p",
        text: "A versão capixaba é frequentemente descrita como mais limpa: urucum para a cor, azeite de oliva ou óleo, tomate, cebola, coentro e cebolinha. O peixe aparece com nitidez. A versão baiana trabalha com o dendê e o leite de coco, que acrescentam corpo, aroma e uma untuosidade que envolve tudo. Não se trata de uma ser mais correta; são duas respostas diferentes à pergunta de como sustentar o sabor do mar.",
      },
      {
        type: "quote",
        text: "Entender uma cozinha é perceber por que ela escolheu um caminho, não apenas repetir os passos.",
      },
      {
        type: "p",
        text: "Do ponto de vista técnico, a gordura define muita coisa. O dendê tem aromas intensos e cor marcante; aquecido em excesso, perde nuances e pode amargar. O leite de coco, rico em gordura, tende a separar quando ferve com vigor. Ambos pedem o mesmo cuidado: fogo moderado e atenção constante. Já o azeite de oliva da versão capixaba exige menos vigilância, mas oferece menos camadas — e a compensação vem do tempero fresco e do tomate bem maduro.",
      },
      { type: "h2", text: "O papel da panela" },
      {
        type: "p",
        text: "A panela de barro não é só tradição visual. A cerâmica aquece devagar e distribui o calor de modo mais uniforme, retendo temperatura depois que o fogo é desligado. Isso favorece um cozimento suave do peixe, cuja proteína se contrai e expulsa água quando exposta a calor alto. Em panelas finas de metal, a mesma receita pede ainda mais atenção à intensidade da chama.",
      },
      {
        type: "p",
        text: "Há também uma dimensão social. A panela vai do fogo à mesa, mantém o cozido quente durante a refeição e convida à partilha. Em muitas casas, ela é parte do ritual: não se serve a moqueca em travessas; serve-se a panela.",
      },
      { type: "h2", text: "O peixe, protagonista frágil" },
      {
        type: "p",
        text: "Peixes de carne firme resistem melhor ao cozimento em líquido. Cortes grossos, em postas, mantêm a forma; filés finos se desfazem com facilidade. Uma marinada curta com limão, alho e sal é comum, mas o ácido também começa a alterar a textura da superfície — por isso, tempos longos de marinada nem sempre são vantagem.",
      },
      {
        type: "p",
        text: "A ordem das camadas importa: cebola, tomate e pimentões formam uma base que protege o peixe do contato direto com o fundo quente. O líquido vem dos próprios vegetais e, na versão baiana, do leite de coco. A panela tampada concentra o vapor e completa o cozimento por cima.",
      },
      { type: "h2", text: "O que fica" },
      {
        type: "p",
        text: "A moqueca mostra que a cozinha brasileira não é um catálogo de pratos típicos, mas um conjunto de soluções técnicas construídas por pessoas, territórios e encontros. Cozinhar bem uma moqueca é compreender gordura, calor, acidez e tempo. É exatamente esse tipo de leitura que a BASE quer oferecer: entender a cozinha, não apenas cozinhar.",
      },
      {
        type: "p",
        text: "Nota editorial: este texto integra a edição de apresentação da BASE. Informações históricas são apresentadas de forma geral e serão revisadas com fontes bibliográficas na fase editorial do portal.",
      },
    ],
  },
  {
    slug: "fogao-a-lenha-memoria-e-tecnica",
    section: "historia",
    kicker: "História",
    title: "Fogão a lenha: memória, fumaça e técnica",
    dek: "Como o calor irregular da lenha moldou cozidos longos e o sabor defumado de tantas cozinhas do interior.",
    author: AUTHOR,
    readingMinutes: 4,
    publishedLabel: "Edição de apresentação",
    image: images.feijao,
    tags: ["fogão a lenha", "feijão", "interior", "história"],
    body: [
      {
        type: "p",
        text: "No fogão a lenha, a chapa não tem botão. O controle vem da posição da panela: mais perto da boca do fogo, calor intenso; mais ao fundo, um calor manso que mantém o feijão em fervura lenta por horas.",
      },
      {
        type: "p",
        text: "Essa geografia da chapa criou um modo de cozinhar baseado em deslocamentos, e não em regulagens. Ela explica por que tantas receitas do interior falam em deixar apurar, sem tempo preciso.",
      },
      { type: "p", text: "Texto demonstrativo da edição de apresentação." },
    ],
  },
  {
    slug: "o-corte-que-muda-o-sabor",
    section: "tecnicas",
    kicker: "Técnicas",
    title: "O corte que muda o sabor: cebola em fatias, cubos e brunoise",
    dek: "O tamanho e a direção do corte alteram a velocidade de cocção, a liberação de compostos e a textura final.",
    author: AUTHOR,
    readingMinutes: 5,
    publishedLabel: "Edição de apresentação",
    image: images.faca,
    tags: ["faca", "cebola", "corte", "brunoise", "técnica"],
    body: [
      {
        type: "p",
        text: "Ao cortar uma cebola, rompemos células e liberamos enzimas que produzem os compostos responsáveis pelo ardor. Quanto mais células rompidas, mais intensa a reação. Uma faca bem afiada rompe menos células do que uma lâmina cega, que esmaga.",
      },
      { type: "h2", text: "Direção importa" },
      {
        type: "p",
        text: "Fatias no sentido das fibras mantêm mais estrutura e resistem a cozimentos longos. Cortes perpendiculares às fibras amolecem mais rápido e se desfazem com facilidade em molhos.",
      },
      { type: "p", text: "Texto demonstrativo da edição de apresentação." },
    ],
  },
  {
    slug: "por-que-o-pao-de-queijo-cresce",
    section: "ciencia",
    kicker: "Ciência",
    title: "Por que o pão de queijo cresce sem fermento?",
    dek: "A escaldadura do polvilho e o vapor do forno explicam a casca fina e o miolo elástico.",
    author: AUTHOR,
    readingMinutes: 5,
    publishedLabel: "Edição de apresentação",
    image: images.paoDeQueijo,
    tags: ["polvilho", "pão de queijo", "amido", "ciência", "gelatinização"],
    body: [
      {
        type: "p",
        text: "O polvilho é amido de mandioca. Quando recebe líquido quente, parte desse amido gelatiniza: os grânulos absorvem água e incham, formando uma massa elástica. É a escaldadura.",
      },
      { type: "h2", text: "O vapor faz o trabalho" },
      {
        type: "p",
        text: "No forno, a água da massa vira vapor e se expande. A rede de amido gelatinizado e os ovos seguram esse vapor, e a bolinha cresce. Não há fermento: há física e química do amido.",
      },
      { type: "p", text: "Texto demonstrativo da edição de apresentação." },
    ],
  },
  {
    slug: "a-mesa-como-lugar-de-conversa",
    section: "conversas-a-mesa",
    kicker: "Conversas à Mesa",
    title: "A mesa como lugar de conversa",
    dek: "Uma série que, na próxima fase, reunirá entrevistas com pessoas que pensam e fazem a cozinha brasileira.",
    author: AUTHOR,
    readingMinutes: 3,
    publishedLabel: "Edição de apresentação",
    image: images.mesa,
    tags: ["conversas", "mesa", "partilha"],
    body: [
      {
        type: "p",
        text: "Conversas à Mesa será a série de entrevistas da BASE. Nesta edição de apresentação, não publicamos entrevistas: apresentamos o formato, que priorizará escuta longa, contexto e perguntas sobre escolhas técnicas e trajetórias.",
      },
      { type: "p", text: "Nenhuma pessoa entrevistada é citada nesta demonstração." },
    ],
  },
  {
    slug: "despensa-brasileira-um-inventario",
    section: "colunas",
    kicker: "Coluna da Redação",
    title: "Despensa brasileira: um inventário em aberto",
    dek: "Mandioca, caju, jabuticaba, pequi, castanha: ingredientes que pedem mais do que adjetivos.",
    author: AUTHOR,
    readingMinutes: 4,
    publishedLabel: "Edição de apresentação",
    image: images.ingredientes,
    tags: ["ingredientes", "mandioca", "pequi", "caju", "despensa"],
    body: [
      {
        type: "p",
        text: "Toda despensa conta uma história de território. A brasileira é vasta e ainda pouco sistematizada para quem cozinha: há ingredientes celebrados e outros quase invisíveis fora de suas regiões.",
      },
      {
        type: "p",
        text: "Esta coluna demonstrativa inaugura um inventário que será aprofundado no futuro Atlas de ingredientes da BASE.",
      },
    ],
  },
];

export function getArticle(slug: string): Article | undefined {
  return articles.find((a) => a.slug === slug);
}
