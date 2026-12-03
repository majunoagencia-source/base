import { images } from "./images";
import type { Recipe } from "./types";

export const recipes: Array<Recipe> = [
  {
    slug: "escargots-a-bourguignonne",
    title: "Escargots à bourguignonne",
    dek: "Manteiga, alho e salsa: um clássico de bistrô em versão de apresentação, ainda não testada pela BASE.",
    image: {
      src: "/base/escargots.jpg",
      alt: "Escargots com manteiga de alho e salsa em prato de cerâmica; imagem ilustrativa gerada por IA",
      width: 1536,
      height: 1024,
    },
    demonstration: true,
    author: "Redação BASE · apresentação",
    origin: "França",
    baseServings: 4,
    prepMinutes: 15,
    cookMinutes: 10,
    difficulty: "Média",
    tags: ["escargots", "frança", "manteiga", "bistrô"],
    allergens: ["Moluscos", "Leite e derivados"],
    equipment: ["Prato refratário para escargots", "Forno", "Faca"],
    ingredients: [
      {
        id: "escargots",
        name: "escargots comestíveis já cozidos, próprios para consumo, escorridos",
        quantity: 24,
        unit: "un",
      },
      { id: "manteiga", name: "manteiga sem sal amolecida", quantity: 120, unit: "g" },
      { id: "salsa", name: "salsa fresca picada", quantity: 20, unit: "g" },
      { id: "alho", name: "dentes de alho bem picados", quantity: 2, unit: "un" },
      { id: "sal", name: "sal e pimenta", quantity: null, unit: "", note: "a gosto" },
    ],
    steps: [
      {
        id: "preparar",
        text: "Preaqueça o forno a 160 °C. Separe os escargots já cozidos e siga as instruções de conservação do fabricante.",
      },
      {
        id: "manteiga",
        text: "Misture a manteiga com alho, salsa, sal e pimenta até distribuir os temperos.",
      },
      {
        id: "montar",
        text: "Acomode os escargots em conchas culinárias limpas e próprias para forno, apoiadas em prato específico. Distribua a manteiga nas aberturas.",
      },
      {
        id: "aquecer",
        text: "Leve ao forno por cerca de 8 a 10 minutos, até aquecer e a manteiga borbulhar. Sirva imediatamente, com cuidado com o prato quente.",
      },
    ],
    notes: [
      "Preparação demonstrativa: requer validação prática antes de publicação editorial definitiva.",
      "Utilize escargots comercializados para alimentação e já cozidos; esta preparação não ensina a processar caracóis coletados.",
      "O tempo pode variar conforme o forno e as orientações do produto.",
    ],
    references: [
      "Referência técnica: L’atelier des Chefs — https://www.atelierdeschefs.fr/recettes/32800/escargots-de-bourgogne-au-beurre-persille/",
    ],
  },
  {
    slug: "pao-de-queijo-de-polvilho-escaldado",
    allergens: ["Leite e derivados", "Ovos"],
    title: "Pão de queijo de polvilho escaldado",
    dek: "Receita demonstrativa que explica cada etapa: da escaldadura ao vapor do forno.",
    image: images.paoDeQueijo,
    baseServings: 4,
    prepMinutes: 30,
    cookMinutes: 25,
    difficulty: "Média",
    origin: "Minas Gerais",
    tags: ["pão de queijo", "polvilho", "minas", "lanche"],
    ingredients: [
      { id: "polvilho-doce", quantity: 250, unit: "g", name: "polvilho doce" },
      { id: "polvilho-azedo", quantity: 250, unit: "g", name: "polvilho azedo" },
      { id: "leite", quantity: 240, unit: "ml", name: "leite integral" },
      { id: "oleo", quantity: 120, unit: "ml", name: "óleo neutro" },
      { id: "agua", quantity: 60, unit: "ml", name: "água" },
      {
        id: "ovos",
        quantity: 2,
        unit: "un",
        name: "ovos grandes",
        note: "em temperatura ambiente",
      },
      { id: "queijo", quantity: 200, unit: "g", name: "queijo meia-cura ralado" },
      { id: "sal", quantity: 10, unit: "g", name: "sal" },
      { id: "untar", quantity: null, unit: "", name: "óleo para untar as mãos", note: "a gosto" },
    ],
    steps: [
      { id: "s1", text: "Misture os dois polvilhos e o sal em uma tigela grande." },
      {
        id: "s2",
        text: "Aqueça leite, óleo e água até ferver e despeje sobre o polvilho, mexendo com colher. Isso é a escaldadura: parte do amido gelatiniza.",
      },
      { id: "s3", text: "Deixe amornar até conseguir tocar a massa, cerca de 10 minutos." },
      { id: "s4", text: "Acrescente os ovos um a um, sovando até a massa ficar lisa e elástica." },
      {
        id: "s5",
        text: "Incorpore o queijo ralado. Com as mãos untadas, modele bolinhas de cerca de 3 cm.",
      },
      { id: "s6", text: "Asse em forno preaquecido a 200 °C por 20 a 25 minutos, até dourar." },
    ],
    notes: [
      "Receita demonstrativa da edição de apresentação, sem avaliação de leitores.",
      "Ao ajustar porções, os ovos são arredondados para a meia unidade mais próxima.",
    ],
  },
];

export function getRecipe(slug: string): Recipe | undefined {
  return recipes.find((r) => r.slug === slug);
}
