import type { SectionSlug } from "./types";

export type SectionInfo = {
  slug: SectionSlug;
  name: string;
  description: string;
  /** "disponivel" tem conteúdo demonstrativo; "futuro" é anunciado para fase posterior. */
  status: "disponivel" | "futuro";
  phase?: string;
};

export const sections: Array<SectionInfo> = [
  {
    slug: "receitas",
    name: "Receitas",
    description: "Receitas comentadas, com o porquê de cada etapa.",
    status: "disponivel",
  },
  {
    slug: "historia",
    name: "História",
    description: "Origens, territórios e encontros que formaram a cozinha brasileira.",
    status: "disponivel",
  },
  {
    slug: "tecnicas",
    name: "Técnicas",
    description: "Gestos, cortes e métodos explicados com precisão.",
    status: "disponivel",
  },
  {
    slug: "ciencia",
    name: "Ciência",
    description: "A química e a física que acontecem na panela.",
    status: "disponivel",
  },
  {
    slug: "conversas-a-mesa",
    name: "Conversas à Mesa",
    description: "Série de entrevistas longas sobre quem pensa a cozinha.",
    status: "disponivel",
  },
  {
    slug: "colunas",
    name: "Colunas",
    description: "Textos autorais de opinião e ensaio.",
    status: "disponivel",
  },
  {
    slug: "dicionario",
    name: "Dicionário",
    description: "Termos da cozinha explicados de forma clara.",
    status: "disponivel",
  },
  {
    slug: "laboratorio",
    name: "Laboratório BASE",
    description: "Testes comparativos e ferramentas de cozinha.",
    status: "futuro",
    phase: "Fase 5",
  },
  {
    slug: "academia",
    name: "Academia",
    description: "Cursos estruturados com progresso individual.",
    status: "futuro",
    phase: "Fase 4",
  },
  {
    slug: "biblioteca",
    name: "Biblioteca",
    description: "Acervo de livros, documentos e materiais de referência.",
    status: "futuro",
    phase: "Fase 4",
  },
  {
    slug: "selecao",
    name: "Seleção",
    description: "Curadoria de utensílios, ingredientes e produtos.",
    status: "futuro",
    phase: "Fase 4",
  },
  {
    slug: "clube",
    name: "Clube BASE",
    description: "Assinatura com acesso a conteúdos e benefícios exclusivos.",
    status: "futuro",
    phase: "Fase 4",
  },
];

export function getSection(slug: string): SectionInfo | undefined {
  return sections.find((s) => s.slug === slug);
}
