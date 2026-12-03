import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { RecipeOpening } from "@/components/home/RecipeOpening";
import { recipes } from "@/content/recipes";
import { articles } from "@/content/articles";
const presentation = recipes.map((recipe) => ({ ...recipe, demonstration: true }));
afterEach(cleanup);
describe("Magazine recipe opening", () => {
  it("opens with escargots and changes the cover manually while keeping keyboard focus", () => {
    render(<RecipeOpening recipes={presentation} publications={[]} />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Escargots");
    const next = screen.getByRole("button", { name: "Próxima receita em destaque" });
    next.focus();
    fireEvent.click(next);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Pão de queijo");
    expect(next).toHaveFocus();
    fireEvent.click(screen.getByRole("button", { name: "Receita anterior em destaque" }));
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Escargots");
    expect(screen.getByRole("link", { name: /Ver receita: Escargots/ })).toHaveAttribute(
      "href",
      "/receitas/escargots-a-bourguignonne",
    );
  });
  it("gives each side story its own real article destination", () => {
    render(<RecipeOpening recipes={presentation} publications={articles.slice(0, 2)} />);
    const aside = screen.getByRole("complementary", { name: "Também nesta edição" });
    const links = [...aside.querySelectorAll("a")];
    expect(links.map((link) => link.getAttribute("href"))).toEqual(
      articles.slice(0, 2).map((article) => "/artigos/" + article.slug),
    );
    expect(links.every((link) => !!link.querySelector("img")?.getAttribute("src"))).toBe(true);
  });
  it("uses a published catalog without filling it with demonstration recipes", () => {
    const real = {
      ...presentation[0]!,
      slug: "receita-publicada",
      title: "Receita publicada",
      demonstration: false,
    };
    render(<RecipeOpening recipes={[real]} publications={[]} />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Receita publicada");
    expect(screen.queryByText("Massa fresca artesanal")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Próxima receita em destaque" })).toBeDisabled();
    expect(screen.getByLabelText("Capa e destaques gastronômicos")).toHaveAttribute(
      "data-single",
      "true",
    );
  });
});
