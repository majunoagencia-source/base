// @vitest-environment node
import { describe, expect, it } from "vitest";
import { PDFDocument } from "pdf-lib";
import {
  videoSource,
  validateClassroomFile,
  certificateText,
  whatsappShare,
  defaultCertificateText,
} from "@/lib/academy";
import type { CourseCertificate } from "@/lib/academy";
import { buildCertificatePdf } from "@/lib/certificate-pdf";
const cert: CourseCertificate = {
  id: "11111111-1111-4111-8111-111111111111",
  user_id: "22222222-2222-4222-8222-222222222222",
  course_id: "33333333-3333-4333-8333-333333333333",
  student_name: "Júlia Conceição",
  share_name: false,
  course_title: "Técnicas de cocção",
  hours: 4.5,
  issuer: "BASE — Portal Gastronômico",
  signer: "Professor de teste",
  template_text: defaultCertificateText,
  theme: "forest",
  background_path: null,
  issued_at: "2026-12-03T12:00:00Z",
  revoked_at: null,
};
describe("Academia media boundaries", () => {
  it("allows native HTTPS videos and normalizes trusted provider embeds", () => {
    expect(videoSource("https://cdn.example.com/aula.mp4?token=test")?.kind).toBe("native");
    expect(videoSource("https://youtu.be/dQw4w9WgXcQ")?.url).toBe(
      "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?rel=0",
    );
    expect(videoSource("https://player.vimeo.com/video/123?h=abc123")?.url).toBe(
      "https://player.vimeo.com/video/123?h=abc123",
    );
  });
  it.each([
    "https://m.youtube.com/watch?v=dQw4w9WgXcQ",
    "https://www.youtube.com/shorts/dQw4w9WgXcQ",
    "https://youtube.com/live/dQw4w9WgXcQ",
    "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?autoplay=1",
  ])("normalizes YouTube variant %s without arbitrary parameters", (url) => {
    expect(videoSource(url)?.url).toBe("https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?rel=0");
  });
  it.each([
    "javascript:alert(1)",
    "http://cdn.example.com/a.mp4",
    "https://user:pass@cdn.example.com/a.mp4",
    "https://evil.example/embed/123",
    "https://youtube.com.evil.example/watch?v=dQw4w9WgXcQ",
  ])("rejects unsafe or unsupported URL %s", (value) => expect(videoSource(value)).toBeNull());
  it("validates actual file headers and supported media types", async () => {
    const mp4 = new File(
      [new Uint8Array([0, 0, 0, 24, 102, 116, 121, 112, 105, 115, 111, 109])],
      "lesson.mp4",
      { type: "video/mp4" },
    );
    expect(await validateClassroomFile(mp4, "video")).toBe("mp4");
    expect(
      await validateClassroomFile(
        new File(["%PDF-1.7 test"], "material.pdf", { type: "application/pdf" }),
        "material",
      ),
    ).toBe("pdf");
    await expect(
      validateClassroomFile(new File(["<html>"], "fake.mp4", { type: "video/mp4" }), "video"),
    ).rejects.toThrow();
    await expect(
      validateClassroomFile(new File(["%PDF-"], "fake.html", { type: "text/html" }), "material"),
    ).rejects.toThrow();
  });
  it("encodes WhatsApp sharing without sending a message", () => {
    const url = new URL(
      whatsappShare("Cozinha & ciência", "https://basegastronomia.com.br/cursos/teste"),
    );
    expect(url.hostname).toBe("wa.me");
    expect(url.searchParams.get("text")).toContain("Cozinha & ciência\nhttps://");
  });
});
describe("Certificate generation", () => {
  it("renders the immutable snapshot fields into the declaration", () => {
    expect(certificateText(cert)).toContain("Júlia Conceição");
    expect(certificateText(cert)).toContain("4,5 horas");
    expect(certificateText(cert)).toContain("Técnicas de cocção");
  });
  it("generates a genuine A4 landscape PDF with accents and one page", async () => {
    const bytes = await buildCertificatePdf(
      cert,
      "https://basegastronomia.com.br/verificar/" + cert.id,
    );
    expect(new TextDecoder().decode(bytes.slice(0, 8))).toContain("%PDF");
    const pdf = await PDFDocument.load(bytes);
    expect(pdf.getPageCount()).toBe(1);
    expect(pdf.getPages()[0]?.getWidth()).toBe(842);
    expect(pdf.getAuthor()).toBe(cert.issuer);
  });
  it("does not export a revoked certificate or silently remove unsupported name characters", async () => {
    await expect(
      buildCertificatePdf(
        { ...cert, revoked_at: cert.issued_at },
        "https://basegastronomia.com.br/verificar/test",
      ),
    ).rejects.toThrow("revogado");
    await expect(
      buildCertificatePdf(
        { ...cert, student_name: "李同学" },
        "https://basegastronomia.com.br/verificar/test",
      ),
    ).rejects.toThrow();
  });
});
