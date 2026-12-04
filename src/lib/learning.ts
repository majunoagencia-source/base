import { z } from "zod";
import { publicEditorialClient } from "./editorial";
export const courseSchema = z.object({
  id: z.uuid(),
  slug: z.string(),
  title: z.string(),
  description: z.string(),
  teacher_id: z.uuid().nullable().optional(),
  access_level: z.enum(["public", "premium"]),
  published: z.boolean(),
});
export const moduleSchema = z.object({
  id: z.uuid(),
  course_id: z.uuid(),
  title: z.string(),
  position: z.number(),
});
export const lessonSchema = z.object({
  id: z.uuid(),
  module_id: z.uuid(),
  title: z.string(),
  body: z.string(),
  video_url: z.string().nullable(),
  free_preview: z.boolean(),
  published: z.boolean().default(true),
  position: z.number(),
});
export const librarySchema = z.object({
  id: z.uuid(),
  title: z.string(),
  description: z.string(),
  author: z.string(),
  publisher: z.string(),
  publication_year: z.number().nullable(),
  license: z.string(),
  distribution_rights: z.string(),
  storage_path: z.string(),
  access_level: z.enum(["public", "premium"]),
  allow_download: z.boolean(),
  published: z.boolean(),
});
export async function courseCatalog() {
  const { data, error } = await publicEditorialClient()
    .from("courses")
    .select("*")
    .eq("published", true)
    .order("title");
  if (error) {
    throw new Error("O catálogo de cursos está temporariamente indisponível.");
  }
  return z.array(courseSchema).parse(data);
}
export async function libraryCatalog() {
  const { data, error } = await publicEditorialClient()
    .from("library_items")
    .select("*")
    .eq("published", true)
    .order("title");
  if (error) {
    throw new Error("A biblioteca está temporariamente indisponível.");
  }
  return z.array(librarySchema).parse(data);
}
