import { z } from "zod";

export const blockSchema = z.object({ type: z.enum(["p", "h2", "quote"]), text: z.string() });
export type Block = z.infer<typeof blockSchema>;
export const articleSchema = z.object({
  id: z.string(), slug: z.string(), title: z.string(), dek: z.string(), section: z.string(),
  kicker: z.string(), author_name: z.string(), status: z.string(), access_level: z.string(),
  body: z.array(blockSchema), tags: z.array(z.string()), cover_key: z.string(),
  reading_minutes: z.number(), seo_title: z.string(), seo_description: z.string(),
  published_at: z.string().nullable(),
});
export type Article = z.infer<typeof articleSchema>;
export const sections: Record<string, string> = {
  historia: "História à mesa", tecnicas: "Técnicas culinárias", ciencia: "Ciência dos alimentos",
  "conversas-a-mesa": "Conversas à mesa", colunas: "Colunistas",
};
export const statusLabels: Record<string, string> = {
  draft: "Rascunho", review: "Em revisão", approved: "Aprovada", published: "Publicada", changes_requested: "Alterações solicitadas",
};
export const covers: Record<string, { label: string; url: string }> = {
  capa: { label: "Chef na cozinha", url: "/base/cover.jpg" },
  feijao: { label: "Feijoada", url: "/base/feijoada.jpg" },
  ingredientes: { label: "Ingredientes e emulsões", url: "/base/emulsion.jpg" },
  paoDeQueijo: { label: "Panificação (ilustração)", url: "/base/bread.jpg" },
  faca: { label: "Faca e utensílios", url: "/base/knife.jpg" },
  mesa: { label: "Cozinha e cultura", url: "/base/course.jpg" },
};
