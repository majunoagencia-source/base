/** Fase 1: conteúdo editorial demonstrativo em módulos locais tipados (sem CMS). */
export type SectionSlug =
  | "receitas"
  | "historia"
  | "tecnicas"
  | "ciencia"
  | "conversas-a-mesa"
  | "colunas"
  | "laboratorio"
  | "dicionario"
  | "academia"
  | "biblioteca"
  | "selecao"
  | "clube";

export type ImageRef = { src: string; alt: string; width: number; height: number };

export type ArticleBlock =
  | { type: "p"; text: string }
  | { type: "h2"; text: string }
  | { type: "quote"; text: string; cite?: string };

export type Article = {
  slug: string;
  section: SectionSlug;
  kicker: string;
  title: string;
  dek: string;
  author: string;
  readingMinutes: number;
  publishedLabel: string;
  image: ImageRef;
  body: Array<ArticleBlock>;
  tags: Array<string>;
  seoTitle?: string;
  seoDescription?: string;
};

export type Ingredient = {
  id: string;
  /** null = não escala (ex.: "sal a gosto"). */
  quantity: number | null;
  unit: string;
  name: string;
  note?: string;
  group?: string;
  scalable?: boolean;
};

export type Recipe = {
  demonstration?: boolean;
  author?: string;
  allergens?: Array<string>;
  equipment?: Array<string>;
  references?: Array<string>;
  restMinutes?: number;
  seoTitle?: string;
  seoDescription?: string;
  slug: string;
  title: string;
  dek: string;
  image: ImageRef;
  baseServings: number;
  prepMinutes: number;
  cookMinutes: number;
  difficulty: "Fácil" | "Média" | "Avançada";
  origin: string;
  ingredients: Array<Ingredient>;
  steps: Array<{ id: string; text: string }>;
  notes: Array<string>;
  tags: Array<string>;
};

export type DictionaryTerm = {
  demonstration?: boolean;
  etymology?: string;
  references?: Array<string>;
  seoTitle?: string;
  seoDescription?: string;
  slug: string;
  term: string;
  category: "Técnica" | "Ingrediente" | "Utensílio" | "Preparo" | "Ciência";
  short: string;
  definition: Array<string>;
  related: Array<string>;
};
