import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { createElement } from "react";
import { articleInputSchema, blockSchema } from "@/lib/editorial";
import { canEdit, canWrite, credentialsSchema, authError } from "@/lib/auth-context";

const draft = {
  slug: "teste-editorial",
  title: "Um novo artigo",
  dek: "Apresentação",
  section: "historia",
  kicker: "História",
  author_name: "Redação",
  status: "draft",
  access_level: "public",
  body: [{ type: "p", text: "Texto" }],
  tags: [],
  cover_key: "capa",
  reading_minutes: 3,
  seo_title: "",
  seo_description: "",
  editorial_note: "",
  published_at: null,
};
describe("Contrato editorial e acesso", () => {
  it("exige data ao publicar, mas aceita rascunho sem data", () => {
    expect(articleInputSchema.safeParse(draft).success).toBe(true);
    expect(articleInputSchema.safeParse({ ...draft, status: "published" }).success).toBe(false);
    expect(
      articleInputSchema.safeParse({
        ...draft,
        status: "published",
        published_at: "2027-01-01T12:00:00Z",
      }).success,
    ).toBe(true);
  });
  it("rejeita slugs que podem alterar a rota, capas remotas e blocos HTML arbitrários", () => {
    expect(articleInputSchema.safeParse({ ...draft, slug: "../admin" }).success).toBe(false);
    expect(
      articleInputSchema.safeParse({ ...draft, cover_key: "https://example.invalid/a.jpg" })
        .success,
    ).toBe(false);
    expect(blockSchema.safeParse({ type: "html", text: "<script>alert(1)</script>" }).success).toBe(
      false,
    );
  });
  it("renderiza marcação inserida em texto como texto escapado", () => {
    const block = blockSchema.parse({ type: "p", text: '<img src=x onerror="alert(1)">' });
    expect(renderToStaticMarkup(createElement("p", null, block.text))).not.toContain("<img");
  });
  it("não confunde assinatura premium com função editorial", () => {
    expect(canEdit(["premium"])).toBe(false);
    expect(canWrite(["premium"])).toBe(false);
    expect(canWrite(["columnist"])).toBe(true);
    expect(canEdit(["columnist"])).toBe(false);
    expect(canEdit(["editor"])).toBe(true);
  });
  it("rejeita cadastro com senha fraca e não expõe detalhes internos de erros", () => {
    expect(
      credentialsSchema.safeParse({ email: "a@example.invalid", password: "123" }).success,
    ).toBe(false);
    expect(authError("email_not_confirmed")).toContain("Confirme");
    expect(authError("sql_internal_details")).not.toContain("sql_internal_details");
  });
});
