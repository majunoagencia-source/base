import { z } from "zod";
import { publicEditorialClient } from "./editorial";
export const portalImages = [
  "cover",
  "escargots",
  "course",
  "bread",
  "cake",
  "pasta",
  "pizza",
  "feijoada",
  "emulsion",
  "crust",
  "science",
  "knife",
  "pan",
  "utensils",
  "books",
  "chef",
  "columnist",
] as const;
export function safePortalImage(value: string) {
  if (/^\/base\/[a-z-]+\.jpg$/.test(value)) return value;
  try {
    const u = new URL(value);
    if (
      u.protocol === "https:" &&
      u.hostname === "ftrooxptrpdrqkrbzels.supabase.co" &&
      u.pathname.startsWith("/storage/v1/object/public/base-media/") &&
      !u.username &&
      !u.password
    )
      return u.href;
  } catch {
    /* only trusted media */
  }
  return "/base/course.jpg";
}
export function safePortalLink(value: string, affiliate = false): string | null {
  if (!affiliate && /^\/(?!\/)[a-z0-9/_-]*$/i.test(value)) return value;
  if (affiliate)
    try {
      const u = new URL(value);
      if (
        u.protocol === "https:" &&
        !u.username &&
        !u.password &&
        !u.port &&
        (u.hostname === "meli.la" ||
          u.hostname === "mercadolivre.com.br" ||
          u.hostname.endsWith(".mercadolivre.com.br"))
      )
        return u.href;
    } catch {
      /* no arbitrary links */
    }
  return null;
}
export const showcaseSchema = z.object({
  id: z.uuid(),
  kind: z.enum(["slide", "course", "product", "professional"]),
  slug: z
    .string()
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
    .max(140),
  title: z.string().min(3).max(180),
  subtitle: z.string().max(180),
  description: z.string().max(4000),
  image: z.string().max(1000),
  href: z.string().max(1500),
  position: z.number().int().min(0).max(999),
  published: z.boolean(),
  demonstration: z.boolean(),
  hours: z.number().int().min(0).max(1000),
  price_cents: z.number().int().min(0).max(100000000),
  location: z.string().max(160),
});
export type Showcase = z.infer<typeof showcaseSchema>;
export const portalSettingsSchema = z.object({
  id: z.literal(true),
  tone: z.enum(["paprika", "berry", "sunshine"]),
  headline: z.string().min(3).max(120),
  intro: z.string().max(400),
  courses_title: z.string().min(3).max(120),
  recipes_title: z.string().min(3).max(120),
  shop_title: z.string().min(3).max(120),
  show_courses: z.boolean(),
  show_recipes: z.boolean(),
  show_shop: z.boolean(),
  show_professionals: z.boolean(),
  autoplay: z.boolean(),
});
export const defaultPortalSettings: z.infer<typeof portalSettingsSchema> = {
  id: true,
  tone: "paprika",
  headline: "Conhecimento que dá gosto.",
  intro:
    "Receitas, boas histórias e novas descobertas. A gastronomia tem um mundo de possibilidades. Vem explorar.",
  courses_title: "Seu próximo ingrediente é conhecimento.",
  recipes_title: "Hoje tem o quê?",
  shop_title: "Bons utensílios. Grandes possibilidades.",
  show_courses: true,
  show_recipes: true,
  show_shop: true,
  show_professionals: true,
  autoplay: true,
};
export async function portalCatalog() {
  try {
    const client = publicEditorialClient();
    const [items, settings] = await Promise.all([
      client.from("portal_showcase").select("*").eq("published", true).order("position"),
      client.from("portal_settings").select("*").eq("id", true).single(),
    ]);
    if (items.error || settings.error) throw new Error("Unavailable");
    return {
      items: z.array(showcaseSchema).parse(items.data),
      settings: portalSettingsSchema.parse(settings.data),
      unavailable: false,
    };
  } catch {
    return { items: [] as Showcase[], settings: defaultPortalSettings, unavailable: true };
  }
}
