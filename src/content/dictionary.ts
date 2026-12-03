import type { DictionaryTerm } from "./types";

export const terms: Array<DictionaryTerm> = [
  {
    slug: "apurar",
    term: "Apurar",
    category: "Técnica",
    short: "Reduzir um líquido pelo cozimento para concentrar sabor.",
    definition: [
      "Cozinhar um caldo, molho ou cozido até evaporar parte da água, intensificando sabor e espessura.",
      "No fogão a lenha, costuma ocorrer na parte mais afastada da boca do fogo.",
    ],
    related: ["reduzir", "refogar"],
  },
  {
    slug: "branquear",
    term: "Branquear",
    category: "Técnica",
    short: "Cozinhar rapidamente em água fervente e interromper no gelo.",
    definition: [
      "Mergulhar um alimento em água fervente por pouco tempo e resfriá-lo imediatamente.",
      "Fixa a cor de vegetais verdes e facilita retirar peles.",
    ],
    related: ["escaldar"],
  },
  {
    slug: "brunoise",
    term: "Brunoise",
    category: "Técnica",
    short: "Corte em cubos muito pequenos, de 2 a 3 mm.",
    definition: [
      "Corte clássico de vegetais em cubos minúsculos e regulares.",
      "Libera sabor rapidamente e se integra a molhos e recheios.",
    ],
    related: ["julienne"],
  },
  {
    slug: "dende",
    term: "Dendê",
    category: "Ingrediente",
    short: "Óleo extraído do fruto da palmeira-de-dendê.",
    definition: [
      "Gordura alaranjada, aromática, central na culinária baiana.",
      "Perde nuances quando superaquecido; pede fogo moderado.",
    ],
    related: ["refogar"],
  },
  {
    slug: "escaldar",
    term: "Escaldar",
    category: "Técnica",
    short: "Despejar líquido quente sobre um ingrediente.",
    definition: [
      "No pão de queijo, o líquido fervente sobre o polvilho gelatiniza parte do amido, criando elasticidade.",
    ],
    related: ["gelatinizacao", "polvilho"],
  },
  {
    slug: "gelatinizacao",
    term: "Gelatinização",
    category: "Ciência",
    short: "Inchaço dos grânulos de amido com água e calor.",
    definition: [
      "Processo em que grânulos de amido absorvem água sob aquecimento e incham, espessando a mistura.",
      "Explica a textura de mingaus, molhos e da massa do pão de queijo.",
    ],
    related: ["polvilho", "escaldar"],
  },
  {
    slug: "julienne",
    term: "Julienne",
    category: "Técnica",
    short: "Corte em tiras finas e longas.",
    definition: ["Tiras de cerca de 2 mm de espessura e 5 cm de comprimento."],
    related: ["brunoise"],
  },
  {
    slug: "maillard",
    term: "Reação de Maillard",
    category: "Ciência",
    short: "Reação entre açúcares e aminoácidos que doura e aromatiza.",
    definition: [
      "Conjunto de reações que acontece em temperaturas altas e gera cor dourada e aromas tostados.",
      "Responsável pela crosta da carne selada e do pão.",
    ],
    related: ["selar"],
  },
  {
    slug: "panela-de-barro",
    term: "Panela de barro",
    category: "Utensílio",
    short: "Panela cerâmica que aquece devagar e retém calor.",
    definition: [
      "Distribui o calor de forma uniforme e mantém o alimento quente à mesa.",
      "Associada à moqueca capixaba.",
    ],
    related: ["apurar"],
  },
  {
    slug: "polvilho",
    term: "Polvilho",
    category: "Ingrediente",
    short: "Amido extraído da mandioca, doce ou azedo.",
    definition: [
      "O polvilho doce é seco sem fermentação; o azedo passa por fermentação natural antes da secagem.",
      "Base do pão de queijo e de biscoitos.",
    ],
    related: ["gelatinizacao", "escaldar"],
  },
  {
    slug: "reduzir",
    term: "Reduzir",
    category: "Técnica",
    short: "Evaporar parte de um líquido para concentrá-lo.",
    definition: ["Sinônimo técnico próximo de apurar, usado sobretudo em molhos."],
    related: ["apurar"],
  },
  {
    slug: "refogar",
    term: "Refogar",
    category: "Preparo",
    short: "Cozinhar aromáticos em gordura até amaciar.",
    definition: [
      "Base de grande parte da cozinha brasileira: alho e cebola em gordura, em fogo médio.",
    ],
    related: ["dende"],
  },
  {
    slug: "selar",
    term: "Selar",
    category: "Técnica",
    short: "Dourar a superfície em calor alto.",
    definition: ["Cria crosta por Maillard. Ao contrário do mito, não impede a perda de suco."],
    related: ["maillard"],
  },
];

export function getTerm(slug: string): DictionaryTerm | undefined {
  return terms.find((t) => t.slug === slug);
}
