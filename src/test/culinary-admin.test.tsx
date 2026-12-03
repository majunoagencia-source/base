import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import type { User } from "@supabase/supabase-js";
import { AuthContext } from "@/lib/auth-context";
import { CulinaryAdmin } from "@/components/site/CulinaryAdmin";
const mocks = vi.hoisted(() => ({ write: vi.fn() }));
vi.mock("@tanstack/react-router", () => ({
  Link: ({ children, to }: { children: React.ReactNode; to: string }) => (
    <a href={to}>{children}</a>
  ),
}));
vi.mock("@/lib/supabase/client", () => ({
  getSupabase: () => ({
    from: () => ({
      select: () => ({ order: () => ({ range: async () => ({ data: [], error: null }) }) }),
      insert: (value: Record<string, unknown>) => {
        mocks.write(value);
        return {
          select: () => ({
            single: async () => ({
              data: { ...value, id: "00000000-0000-4000-a000-000000000100", revision: 1 },
              error: null,
            }),
          }),
        };
      },
    }),
  }),
}));
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});
describe("Formulário do CMS culinário", () => {
  it("não oferece edição para membro sem função editorial", () => {
    render(
      <AuthContext.Provider
        value={{ user: { id: "member" } as User, roles: [], loading: false, error: "" }}
      >
        <CulinaryAdmin />
      </AuthContext.Provider>,
    );
    expect(screen.queryByRole("button", { name: "Salvar conteúdo" })).not.toBeInTheDocument();
    expect(screen.getByText(/conta editorial autorizada/)).toBeInTheDocument();
  });
  it("salva um verbete estruturado associado ao usuário autenticado", async () => {
    const id = "00000000-0000-4000-a000-000000000001";
    render(
      <AuthContext.Provider
        value={{ user: { id } as User, roles: ["editor"], loading: false, error: "" }}
      >
        <CulinaryAdmin />
      </AuthContext.Provider>,
    );
    await screen.findByText("Nenhum conteúdo cadastrado.");
    fireEvent.click(screen.getByRole("button", { name: "Novo verbete" }));
    fireEvent.change(screen.getByRole("textbox", { name: "Título" }), {
      target: { value: "Técnica da BASE" },
    });
    fireEvent.change(screen.getByRole("textbox", { name: /Endereço da publicação/ }), {
      target: { value: "tecnica-da-base" },
    });
    fireEvent.change(screen.getByRole("textbox", { name: "Definição resumida" }), {
      target: { value: "Definição do autor" },
    });
    fireEvent.change(screen.getByRole("textbox", { name: /Explicação aprofundada/ }), {
      target: { value: "Primeiro parágrafo\nSegundo parágrafo" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Salvar conteúdo" }));
    expect(
      await screen.findByText("Conteúdo salvo no painel. Rascunhos e revisões não são públicos."),
    ).toBeInTheDocument();
    expect(mocks.write).toHaveBeenCalledWith(
      expect.objectContaining({
        owner_id: id,
        kind: "term",
        slug: "tecnica-da-base",
        status: "draft",
        payload: expect.objectContaining({
          definition: ["Primeiro parágrafo", "Segundo parágrafo"],
        }),
      }),
    );
  });
});
