import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import type { ComponentType } from "react";
vi.mock("@tanstack/react-router", () => ({
  createFileRoute: () => (options: unknown) => ({
    options,
    useLoaderData: () => ({
      articles: [],
      featured: [],
      unavailable: false,
      culinary: { recipes: [], terms: [], unavailable: false },
    }),
  }),
}));
vi.mock("@/components/base-published-articles", () => ({ PublishedArticles: () => null }));
vi.mock("@/components/base-recipe-library", () => ({
  RecipeLibrary: () => <p>Caderno inicial</p>,
}));
import { Route } from "@/routes/index";
afterEach(cleanup);
describe("Homepage access to working modules", () => {
  it("takes the main navigation to actual modules and closes the mobile menu", () => {
    const Home = Route.options.component as ComponentType;
    render(<Home />);
    const nav = screen.getByRole("navigation", { name: "Menu principal" });
    for (const link of within(nav).getAllByRole("link"))
      expect(link.getAttribute("href")).not.toMatch(/^#/u);
    const academy = within(nav).getByRole("link", { name: "Academia" });
    expect(academy).toHaveAttribute("href", "/academia");
    expect(within(nav).getByRole("link", { name: "Biblioteca" })).toHaveAttribute(
      "href",
      "/biblioteca",
    );
    expect(screen.getByRole("link", { name: "Pesquisar em toda a BASE" })).toHaveAttribute(
      "href",
      "/busca",
    );
    const menu = screen.getByRole("button", { name: "Menu de navegação" });
    fireEvent.click(menu);
    expect(menu).toHaveAttribute("aria-expanded", "true");
    academy.addEventListener("click", (e) => e.preventDefault());
    fireEvent.click(academy);
    expect(menu).toHaveAttribute("aria-expanded", "false");
  });
  it("labels short demos as summaries and points the academy call to action at the catalog", () => {
    const Home = Route.options.component as ComponentType;
    render(<Home />);
    expect(screen.getByRole("link", { name: "Abrir catálogo da Academia" })).toHaveAttribute(
      "href",
      "/academia",
    );
    expect(screen.queryByText("Ler matéria")).not.toBeInTheDocument();
    expect(screen.getAllByText("Ler resumo")).toHaveLength(3);
    expect(screen.getByText("Seleção BASE.").closest("section")).toHaveTextContent("Em preparação");
  });
});
