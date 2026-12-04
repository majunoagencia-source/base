import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import type { PDFFont } from "pdf-lib";
import { certificateText } from "./academy";
import type { CourseCertificate } from "./academy";
function lines(text: string, font: PDFFont, size: number, width: number): Array<string> {
  const result: Array<string> = [];
  let line = "";
  const words = text
    .replace(/\s+/gu, " ")
    .split(" ")
    .flatMap((word) => {
      const chunks: string[] = [];
      let chunk = "";
      for (const char of word) {
        if (chunk && font.widthOfTextAtSize(chunk + char, size) > width) {
          chunks.push(chunk);
          chunk = "";
        }
        chunk += char;
      }
      if (chunk) chunks.push(chunk);
      return chunks;
    });
  for (const word of words) {
    const next = line ? line + " " + word : word;
    if (font.widthOfTextAtSize(next, size) > width && line) {
      result.push(line);
      line = word;
    } else line = next;
  }
  if (line) result.push(line);
  return result;
}
export async function buildCertificatePdf(
  cert: CourseCertificate,
  verificationUrl: string,
  background?: Uint8Array,
): Promise<Uint8Array> {
  if (cert.revoked_at) throw new Error("Este certificado foi revogado.");
  const pdf = await PDFDocument.create();
  const page = pdf.addPage([842, 595]);
  const serif = await pdf.embedFont(StandardFonts.TimesRoman);
  const sans = await pdf.embedFont(StandardFonts.Helvetica);
  const green = rgb(0.125, 0.224, 0.18);
  const gold = rgb(0.65, 0.53, 0.32);
  const ink = rgb(0.13, 0.15, 0.13);
  page.drawRectangle({ x: 0, y: 0, width: 842, height: 595, color: rgb(0.99, 0.98, 0.95) });
  if (background) {
    const png = background[0] === 137;
    const image = png ? await pdf.embedPng(background) : await pdf.embedJpg(background);
    page.drawImage(image, { x: 0, y: 0, width: 842, height: 595 });
  }
  page.drawRectangle({
    x: 24,
    y: 24,
    width: 794,
    height: 547,
    borderColor: cert.theme === "forest" ? green : gold,
    borderWidth: 2,
  });
  page.drawRectangle({
    x: 33,
    y: 33,
    width: 776,
    height: 529,
    borderColor: gold,
    borderWidth: 0.5,
  });
  const center = (text: string, y: number, size: number, font = sans) => {
    size = Math.min(size, 710 / Math.max(1, font.widthOfTextAtSize(text, 1)));
    const width = font.widthOfTextAtSize(text, size);
    page.drawText(text, { x: (842 - width) / 2, y, size, font, color: ink });
  };
  center("BASE", 504, 40, serif);
  center("ACADEMIA · PORTAL GASTRONÔMICO", 484, 9);
  center("CERTIFICADO DE CONCLUSÃO", 428, 27, serif);
  const nameSize = Math.max(
    14,
    Math.min(31, 680 / Math.max(1, serif.widthOfTextAtSize(cert.student_name, 1))),
  );
  center(cert.student_name, 373, nameSize, serif);
  const paragraph = lines(certificateText(cert), sans, 13, 630);
  if (paragraph.length > 8)
    throw new Error(
      "Texto do modelo muito longo para o PDF. Reduza-o nas configurações do certificado.",
    );
  paragraph.forEach((line, index) => center(line, 325 - index * 21, 13));
  center(cert.issuer, 126, 12);
  if (cert.signer) center(cert.signer, 105, 11, serif);
  center(
    new Date(cert.issued_at).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" }),
    79,
    10,
  );
  center("Curso livre. Validação e autenticidade no endereço abaixo.", 59, 8);
  const verification = lines(verificationUrl, sans, 7, 710);
  verification.slice(0, 2).forEach((line, index) => center(line, 45 - index * 9, 7));
  pdf.setTitle("Certificado — " + cert.course_title);
  pdf.setAuthor(cert.issuer);
  return pdf.save();
}
