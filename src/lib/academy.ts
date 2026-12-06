import { z } from "zod";
export const assetSchema = z.object({
  id: z.uuid(),
  course_id: z.uuid(),
  lesson_id: z.uuid().nullable(),
  kind: z.enum(["video", "material", "certificate_background"]),
  name: z.string(),
  storage_path: z.string(),
  mime_type: z.string(),
  size_bytes: z.number(),
  rights_note: z.string(),
  created_at: z.string(),
});
export type CourseAsset = z.infer<typeof assetSchema>;
export const certificateSettingsSchema = z.object({
  course_id: z.uuid(),
  enabled: z.boolean(),
  hours: z.number().positive().max(1000),
  issuer: z.string().min(3).max(180),
  signer: z.string().max(180),
  template_text: z.string().min(20).max(2000),
  theme: z.enum(["forest", "classic"]),
  background_asset_id: z.uuid().nullable(),
});
export const certificateSchema = z.object({
  id: z.uuid(),
  user_id: z.uuid(),
  course_id: z.uuid(),
  student_name: z.string(),
  share_name: z.boolean(),
  course_title: z.string(),
  hours: z.number(),
  issuer: z.string(),
  signer: z.string(),
  template_text: z.string(),
  theme: z.enum(["forest", "classic"]),
  background_path: z.string().nullable(),
  issued_at: z.string(),
  revoked_at: z.string().nullable(),
});
export type CourseCertificate = z.infer<typeof certificateSchema>;
export const commentSchema = z.object({
  id: z.uuid(),
  lesson_id: z.uuid(),
  user_id: z.uuid(),
  body: z.string(),
  status: z.enum(["pending", "approved", "hidden"]),
  created_at: z.string(),
});
export const defaultCertificateText =
  "Certificamos que {nome} concluiu o curso livre {curso}, com carga horária de {horas} horas.";
export function certificateText(
  value: Pick<CourseCertificate, "template_text" | "student_name" | "course_title" | "hours">,
): string {
  return value.template_text
    .replaceAll("{nome}", value.student_name)
    .replaceAll("{curso}", value.course_title)
    .replaceAll("{horas}", value.hours.toLocaleString("pt-BR"));
}
export type VideoSource = { kind: "native" | "embed"; url: string };
export function videoSource(value: string | null): VideoSource | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || url.username || url.password || url.port) return null;
    if (/\.(mp4|webm)$/iu.test(url.pathname)) return { kind: "native", url: url.href };
    let id: string | null = null;
    if (
      ["www.youtube.com", "youtube.com", "m.youtube.com"].includes(url.hostname) &&
      url.pathname === "/watch"
    )
      id = url.searchParams.get("v");
    if (url.hostname === "youtu.be") id = url.pathname.slice(1);
    if (
      [
        "www.youtube.com",
        "youtube.com",
        "m.youtube.com",
        "www.youtube-nocookie.com",
        "youtube-nocookie.com",
      ].includes(url.hostname)
    ) {
      const match = url.pathname.match(/^\/(?:embed|shorts|live)\/([a-zA-Z0-9_-]{11})\/?$/u);
      if (match?.[1]) id = match[1];
    }
    if (id && /^[a-zA-Z0-9_-]{11}$/u.test(id))
      return { kind: "embed", url: `https://www.youtube-nocookie.com/embed/${id}?rel=0` };
    if (["vimeo.com", "player.vimeo.com"].includes(url.hostname)) {
      const match = url.pathname.match(/^\/(?:video\/)?(\d+)$/u);
      if (match?.[1]) {
        const embed = new URL("https://player.vimeo.com/video/" + match[1]);
        const hash = url.searchParams.get("h");
        if (hash && /^[a-zA-Z0-9]+$/u.test(hash)) embed.searchParams.set("h", hash);
        return { kind: "embed", url: embed.href };
      }
    }
    return null;
  } catch {
    return null;
  }
}
export function whatsappShare(title: string, url: string): string {
  return "https://wa.me/?text=" + encodeURIComponent(title + "\n" + url);
}
export async function validateClassroomFile(
  file: File,
  kind: CourseAsset["kind"],
): Promise<string> {
  const limits = {
    video: 50 * 1024 * 1024,
    material: 20 * 1024 * 1024,
    certificate_background: 2 * 1024 * 1024,
  };
  if (!file.size || file.size > limits[kind])
    throw new Error(`Arquivo vazio ou maior que ${limits[kind] / 1024 / 1024} MB.`);
  const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  const text = new TextDecoder().decode(bytes);
  if (kind === "video" && file.type === "video/mp4" && text.slice(4, 8) === "ftyp") return "mp4";
  if (
    kind === "video" &&
    file.type === "video/webm" &&
    bytes[0] === 0x1a &&
    bytes[1] === 0x45 &&
    bytes[2] === 0xdf &&
    bytes[3] === 0xa3
  )
    return "webm";
  if (kind === "material" && file.type === "application/pdf" && text.startsWith("%PDF-"))
    return "pdf";
  if (
    kind === "certificate_background" &&
    file.type === "image/jpeg" &&
    bytes[0] === 255 &&
    bytes[1] === 216 &&
    bytes[2] === 255
  )
    return "jpg";
  if (
    kind === "certificate_background" &&
    file.type === "image/png" &&
    bytes[0] === 137 &&
    text.slice(1, 4) === "PNG"
  )
    return "png";
  throw new Error(
    "Formato ou conteúdo do arquivo inválido. Use MP4/WebM, PDF ou PNG/JPEG conforme a finalidade.",
  );
}
