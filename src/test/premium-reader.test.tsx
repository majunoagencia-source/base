import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import type { User } from "@supabase/supabase-js";
import { AuthContext } from "@/lib/auth-context";
import { PremiumArticleReader } from "@/components/site/PremiumArticleReader";
const mocks = vi.hoisted(() => ({ query: vi.fn() }));
vi.mock("@/lib/supabase/client", () => ({
  getSupabase: () => ({
    from: () => ({
      select: () => ({
        eq: () => ({ eq: () => ({ eq: () => ({ lte: () => ({ maybeSingle: mocks.query }) }) }) }),
      }),
    }),
  }),
}));
vi.mock("@tanstack/react-router", () => ({
  Link: ({ children, to }: { children: React.ReactNode; to: string }) => (
    <a href={to}>{children}</a>
  ),
}));
const row = {
  id: "00000000-0000-4000-a000-000000000100",
  author_id: "00000000-0000-4000-a000-000000000001",
  slug: "artigo-premium",
  title: "Artigo premium",
  dek: "Prévia",
  section: "historia",
  kicker: "História",
  author_name: "Autora",
  status: "published",
  access_level: "premium",
  body: [{ type: "p", text: "Texto privado autorizado" }],
  tags: [],
  cover_key: "capa",
  reading_minutes: 4,
  seo_title: "",
  seo_description: "",
  editorial_note: "",
  published_at: "2026-01-01T12:00:00Z",
  created_at: "2026-01-01",
  updated_at: "2026-01-01",
};
function view(id: string | null) {
  return (
    <AuthContext.Provider
      value={{ user: id ? ({ id } as User) : null, roles: [], loading: false, error: "" }}
    >
      <PremiumArticleReader slug="artigo-premium" />
    </AuthContext.Provider>
  );
}
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});
describe("Leitura premium", () => {
  it("visitante recebe convite de login sem consultar texto privado", () => {
    render(view(null));
    expect(screen.getByRole("link", { name: "Entrar na conta" })).toBeInTheDocument();
    expect(mocks.query).not.toHaveBeenCalled();
  });
  it("recusa leitura quando o banco não autoriza a conta", async () => {
    mocks.query.mockResolvedValue({ data: null, error: null });
    render(view("membro-gratuito"));
    expect(
      await screen.findByText("Sua conta não tem acesso ativo a este artigo."),
    ).toBeInTheDocument();
    expect(screen.queryByText("Texto privado autorizado")).not.toBeInTheDocument();
  });
  it("exibe o texto autorizado e remove ao sair da conta", async () => {
    mocks.query.mockResolvedValue({ data: row, error: null });
    const rendered = render(view("membro-premium"));
    expect(await screen.findByText("Texto privado autorizado")).toBeInTheDocument();
    rendered.rerender(view(null));
    expect(screen.queryByText("Texto privado autorizado")).not.toBeInTheDocument();
  });
  it("uma resposta atrasada da conta anterior não reaparece após logout", async () => {
    let resolve!: (value: unknown) => void;
    mocks.query.mockReturnValue(
      new Promise((done) => {
        resolve = done;
      }),
    );
    const rendered = render(view("membro-premium"));
    rendered.rerender(view(null));
    resolve({ data: row, error: null });
    await Promise.resolve();
    expect(screen.queryByText("Texto privado autorizado")).not.toBeInTheDocument();
  });
});
