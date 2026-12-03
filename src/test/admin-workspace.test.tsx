import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
  RouterProvider,
} from "@tanstack/react-router";
import type { User } from "@supabase/supabase-js";
import { AuthContext } from "@/lib/auth-context";
import { AdminShell } from "@/components/admin/AdminShell";
import { EditorialAdmin } from "@/components/site/EditorialAdmin";
const mocks = vi.hoisted(() => ({ fail: false }));
const author = "11111111-1111-4111-8111-111111111111";
const rows = [
  {
    id: "22222222-2222-4222-8222-222222222222",
    title: "Emulsões na cozinha",
    slug: "emulsoes",
    status: "draft",
    published_at: null,
  },
  {
    id: "33333333-3333-4333-8333-333333333333",
    title: "Histórias da mesa",
    slug: "historias",
    status: "review",
    published_at: null,
  },
  {
    id: "44444444-4444-4444-8444-444444444444",
    title: "Ciência do pão",
    slug: "ciencia",
    status: "published",
    published_at: "2026-01-01T00:00:00Z",
  },
].map((row) => ({
  ...row,
  author_id: author,
  dek: "Descrição editorial",
  section: "historia",
  kicker: "Revista",
  author_name: "Autor de teste",
  access_level: "public",
  body: [{ type: "p", text: "Texto editorial de teste." }],
  tags: [],
  cover_key: "capa",
  reading_minutes: 5,
  seo_title: "",
  seo_description: "",
  editorial_note: "",
  created_at: "2026-01-01",
  updated_at: "2026-01-01",
}));
vi.mock("@/lib/supabase/client", () => ({
  getSupabase: () => ({
    from: (table: string) => ({
      select: () =>
        table === "article_reviews"
          ? Promise.resolve({ data: [], error: null })
          : {
              order: () =>
                Promise.resolve({
                  data: table === "articles" ? rows : [],
                  error: mocks.fail ? { message: "Unavailable" } : null,
                }),
            },
    }),
  }),
}));
function show() {
  const root = createRootRoute({ component: Outlet });
  const page = createRoute({
    getParentRoute: () => root,
    path: "/admin",
    component: () => (
      <AuthContext.Provider
        value={{
          user: { id: author, email: "teste@example.com" } as User,
          roles: ["admin"],
          loading: false,
          error: "",
        }}
      >
        <AdminShell pathname="/admin">
          <EditorialAdmin />
        </AdminShell>
      </AuthContext.Provider>
    ),
  });
  const router = createRouter({
    routeTree: root.addChildren([page]),
    history: createMemoryHistory({ initialEntries: ["/admin"] }),
  });
  return render(<RouterProvider router={router} />);
}
beforeEach(() => {
  mocks.fail = false;
});
afterEach(cleanup);
describe("BASE editorial workspace", () => {
  it("filters the loaded acervo by accent-insensitive title and status, and opens the selected record", async () => {
    show();
    const heading = await screen.findByRole("heading", { name: "Suas publicações" });
    const aside = heading.closest("aside");
    if (!aside) throw new Error("Missing document list");
    const list = within(aside);
    await list.findByText("Emulsões na cozinha");
    fireEvent.change(list.getByRole("textbox", { name: "Buscar publicações" }), {
      target: { value: "emulsoes" },
    });
    expect(list.queryByText("Histórias da mesa")).not.toBeInTheDocument();
    fireEvent.click(list.getByRole("button", { name: /Emulsões na cozinha/ }));
    expect(screen.getByLabelText("Título")).toHaveValue("Emulsões na cozinha");
    fireEvent.click(list.getByRole("button", { name: /^Revisão$/ }));
    expect(list.getByText("Nenhum resultado para esta busca e filtro.")).toBeInTheDocument();
    fireEvent.change(list.getByRole("textbox", { name: "Buscar publicações" }), {
      target: { value: "" },
    });
    expect(list.getByText("Histórias da mesa")).toBeInTheDocument();
    expect(list.queryByText("Emulsões na cozinha")).not.toBeInTheDocument();
  });
  it("does not present zero as a measured count when loading fails", async () => {
    show();
    await screen.findByRole("button", { name: /Ciência do pão/ });
    const metrics = screen.getByLabelText("Resumo das publicações acessíveis");
    expect([...metrics.querySelectorAll("strong")].map((node) => node.textContent)).toEqual([
      "3",
      "1",
      "1",
      "0",
    ]);
    cleanup();
    mocks.fail = true;
    show();
    await screen.findByText("Acervo indisponível. Recarregue para tentar novamente.");
    expect(
      [
        ...screen.getByLabelText("Resumo das publicações acessíveis").querySelectorAll("strong"),
      ].map((node) => node.textContent),
    ).toEqual(["—", "—", "—", "—"]);
  });
  it("opens and closes the mobile navigation using its real control", async () => {
    show();
    const toggle = await screen.findByRole("button", { name: "Abrir navegação administrativa" });
    fireEvent.click(toggle);
    expect(screen.getByRole("button", { name: "Fechar navegação" })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.getByRole("button", { name: "Abrir navegação administrativa" })).toHaveAttribute(
      "aria-expanded",
      "false",
    );
  });
});
