import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { ShoppingList } from "@/components/site/ShoppingList";
import { recipes } from "@/content/recipes";
afterEach(() => {
  cleanup();
  localStorage.clear();
});
describe("Shopping list opened from a published recipe", () => {
  it("retains a recipe outside the demonstration catalog after effects run", () => {
    const recipe = {
      ...recipes[0]!,
      slug: "receita-publicada",
      demonstration: false,
      baseServings: 4,
      ingredients: [
        {
          id: "farinha",
          name: "Farinha de teste do catálogo",
          quantity: 200,
          unit: "g",
          scalable: true,
        },
      ],
    };
    render(<ShoppingList initialRecipes="receita-publicada:8" recipes={[recipe]} />);
    expect(screen.getByText(/400 g Farinha de teste do catálogo/u)).toBeInTheDocument();
    expect(screen.queryByText("Nenhuma lista selecionada.")).not.toBeInTheDocument();
  });
});
