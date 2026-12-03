export type Ingredient = { name: string; quantity: number | null; unit: string };
export type RecipeStep = { title: string; description: string; seconds: number };
export type Recipe = {
  slug: string;
  title: string;
  image: string;
  description: string;
  servings: number;
  yieldLabel: string;
  total: string;
  difficulty: string;
  ingredients: Array<Ingredient>;
  steps: Array<RecipeStep>;
  tip: string;
  allergens: string;
};

export const recipes: Array<Recipe> = [
  {
    slug: "massa-fresca-artesanal",
    title: "Massa fresca artesanal",
    image: "pasta",
    description: "Uma massa de farinha e ovos, com textura firme e sabor delicado.",
    servings: 4,
    yieldLabel: "porções",
    total: "60 min",
    difficulty: "Intermediário",
    ingredients: [
      { name: "Farinha de trigo", quantity: 400, unit: "g" },
      { name: "Ovos sem casca", quantity: 200, unit: "g" },
      { name: "Sal para a água", quantity: null, unit: "a gosto" },
    ],
    steps: [
      {
        title: "Misture",
        description: "Faça uma cavidade na farinha e incorpore os ovos até formar uma massa.",
        seconds: 0,
      },
      {
        title: "Sove",
        description:
          "Trabalhe a massa até ficar lisa e homogênea. Ajuste a umidade conforme a absorção da farinha.",
        seconds: 0,
      },
      {
        title: "Descanse",
        description: "Cubra para evitar o ressecamento e deixe a massa descansar.",
        seconds: 1800,
      },
      {
        title: "Abra e corte",
        description: "Abra com rolo ou cilindro e corte no formato desejado.",
        seconds: 0,
      },
      {
        title: "Cozinhe",
        description:
          "Cozinhe em água fervente salgada, verificando a textura até o ponto desejado.",
        seconds: 0,
      },
    ],
    tip: "O descanso favorece o relaxamento da rede de glúten. A absorção varia conforme a farinha; não adicione líquido automaticamente.",
    allergens: "Trigo (glúten) e ovos.",
  },
  {
    slug: "pizza-fermentacao-lenta",
    title: "Pizza de fermentação lenta",
    image: "pizza",
    description: "Uma massa de hidratação moderada com fermentação refrigerada.",
    servings: 4,
    yieldLabel: "pizzas",
    total: "18–24 h (estimativa)",
    difficulty: "Intermediário",
    ingredients: [
      { name: "Farinha de trigo", quantity: 600, unit: "g" },
      { name: "Água", quantity: 390, unit: "g" },
      { name: "Sal", quantity: 12, unit: "g" },
      { name: "Fermento biológico seco", quantity: 1.2, unit: "g" },
      { name: "Molho e cobertura", quantity: null, unit: "a gosto" },
    ],
    steps: [
      {
        title: "Misture",
        description:
          "Misture farinha, fermento e água; incorpore o sal e trabalhe até obter uma massa uniforme.",
        seconds: 0,
      },
      {
        title: "Descanse",
        description: "Cubra a massa e deixe descansar brevemente antes de dividir.",
        seconds: 900,
      },
      {
        title: "Boleie e refrigere",
        description:
          "Divida em bolas, coloque em recipientes fechados e refrigere por cerca de 18 a 24 horas, ajustando ao desenvolvimento da massa.",
        seconds: 0,
      },
      {
        title: "Abra e cubra",
        description:
          "Retire da geladeira com antecedência suficiente para abrir a massa sem rasgar. Adicione a cobertura.",
        seconds: 0,
      },
      {
        title: "Asse",
        description:
          "Asse no forno preaquecido, na temperatura permitida pelo equipamento, até a massa estar cozida e dourada.",
        seconds: 0,
      },
    ],
    tip: "A quantidade de fermento, temperatura da massa e temperatura da geladeira alteram a duração da fermentação. Ajuste pelos sinais da massa.",
    allergens: "Trigo (glúten); outros dependem da cobertura.",
  },
  {
    slug: "pao-artesanal",
    title: "Pão artesanal de casca crocante",
    image: "bread",
    description: "Um pão simples de farinha, água, sal e fermento.",
    servings: 1,
    yieldLabel: "pão(s)",
    total: "3–4 h (estimativa)",
    difficulty: "Intermediário",
    ingredients: [
      { name: "Farinha de trigo", quantity: 500, unit: "g" },
      { name: "Água", quantity: 330, unit: "g" },
      { name: "Sal", quantity: 10, unit: "g" },
      { name: "Fermento biológico seco", quantity: 5, unit: "g" },
    ],
    steps: [
      {
        title: "Prepare a massa",
        description: "Misture os ingredientes e sove até desenvolver uma massa elástica.",
        seconds: 0,
      },
      {
        title: "Primeira fermentação",
        description:
          "Cubra e deixe crescer até ficar visivelmente aerada; o tempo varia com a temperatura.",
        seconds: 0,
      },
      {
        title: "Modele",
        description: "Modele o pão preservando parte dos gases da fermentação.",
        seconds: 0,
      },
      {
        title: "Segunda fermentação",
        description: "Deixe crescer novamente, observando o desenvolvimento da massa.",
        seconds: 0,
      },
      {
        title: "Asse",
        description:
          "Preaqueça o forno a 220 °C. Asse até o pão ficar bem dourado e completamente cozido, verificando a partir de 25 minutos.",
        seconds: 1500,
      },
      {
        title: "Resfrie",
        description: "Coloque sobre uma grade e espere esfriar antes de fatiar.",
        seconds: 0,
      },
    ],
    tip: "Não aumente o tempo de forno proporcionalmente ao rendimento. O tamanho de cada pão e a distribuição do calor importam.",
    allergens: "Trigo (glúten).",
  },
];

export function scaledQuantity(
  quantity: number | null,
  servings: number,
  original: number,
): string {
  if (quantity === null) {
    return "";
  }
  if (!Number.isFinite(servings) || !Number.isFinite(original) || original <= 0 || servings <= 0) {
    throw new RangeError("Rendimento inválido");
  }
  return ((quantity * servings) / original).toLocaleString("pt-BR", { maximumFractionDigits: 2 });
}

export function secondsRemaining(deadline: number, now: number): number {
  return Math.max(0, Math.ceil((deadline - now) / 1000));
}
