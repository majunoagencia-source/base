import { publicEditorialClient } from "./editorial";
import { sitemapStaticPaths, sitemapXml } from "./seo";
import { z } from "zod";
const slug = z
  .string()
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/u)
  .max(160);
const article = z.object({ slug, updated_at: z.string() });
const culinary = z.object({ slug, kind: z.enum(["recipe", "term"]) });
const course = z.object({ slug });
export async function sitemapResponse(): Promise<Response> {
  try {
    const client = publicEditorialClient();
    const now = new Date().toISOString();
    // Explicit ordering and pagination; never publish a silently truncated sitemap.
    const entries: Array<{ path: string; modified?: string }> = sitemapStaticPaths.map((path) => ({
      path,
    }));
    for (const table of ["articles", "culinary_entries", "courses"] as const) {
      for (let start = 0; ; start += 200) {
        let query = client
          .from(table)
          .select(
            table === "articles"
              ? "slug,updated_at"
              : table === "culinary_entries"
                ? "slug,kind"
                : "slug",
          )
          .order("id")
          .range(start, start + 199);
        query =
          table === "courses"
            ? query.eq("published", true)
            : query.eq("status", "published").lte("published_at", now);
        if (table === "articles") query = query.eq("access_level", "public");
        const result = await query;
        if (result.error) throw result.error;
        for (const row of result.data ?? []) {
          if (table === "articles") {
            const value = article.parse(row);
            entries.push({ path: "/artigos/" + value.slug, modified: value.updated_at });
          } else if (table === "culinary_entries") {
            const value = culinary.parse(row);
            entries.push({
              path: (value.kind === "recipe" ? "/receitas/" : "/dicionario/") + value.slug,
            });
          } else {
            const value = course.parse(row);
            entries.push({ path: "/cursos/" + value.slug });
          }
        }
        if ((result.data?.length ?? 0) < 200) break;
        if (start >= 9800) throw new Error("Sitemap exige particionamento por catálogo");
      }
    }
    return new Response(sitemapXml(entries), {
      headers: {
        "content-type": "application/xml; charset=utf-8",
        "cache-control": "public, max-age=300",
        "x-content-type-options": "nosniff",
      },
    });
  } catch (error) {
    console.error("Sitemap indisponível", error);
    return new Response("Sitemap temporariamente indisponível.", {
      status: 503,
      headers: {
        "content-type": "text/plain; charset=utf-8",
        "cache-control": "no-store",
        "retry-after": "300",
      },
    });
  }
}
