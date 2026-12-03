import { images } from "./images";
import type { Recipe } from "./types";

export const recipes: Array<Recipe> = [
  {
    slug: "pao-de-queijo-de-polvilho-escaldado",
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
