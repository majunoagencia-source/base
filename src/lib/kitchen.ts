import { normalize } from "./search";
import { recipes } from "@/content/recipes";
import type { Recipe } from "@/content/types";
import { clampServings, scaleQuantity } from "./scale";
export type ShoppingItem = {
  name: string;
  quantity: number | null;
  unit: string;
  checked: boolean;
};
export type RecipeSelection = { slug: string; servings: number };
export function parseSelections(
  value: string,
  catalog: Array<Recipe> = recipes,
): Array<RecipeSelection> {
  return value
    .split(",")
    .slice(0, 20)
    .flatMap((part) => {
      const [slug, count] = part.split(":");
      if (!slug || !catalog.some((r) => r.slug === slug)) {
        return [];
      }
      const servings = Number(count);
      if (!Number.isFinite(servings) || servings < 1 || servings > 24) {
        return [];
      }
      return [{ slug, servings: clampServings(servings) }];
    });
}
export function makeShoppingList(
  selections: Array<RecipeSelection>,
  catalog: Array<Recipe> = recipes,
): Array<ShoppingItem> {
  const items = new Map<string, ShoppingItem>();
  for (const selection of selections) {
    const recipe = catalog.find((r) => r.slug === selection.slug);
    if (!recipe) {
      continue;
    }
    for (const ingredient of recipe.ingredients) {
      const scaled = scaleQuantity(ingredient, recipe.baseServings, selection.servings);
      const unit =
        ingredient.unit === "kg" ? "g" : ingredient.unit === "l" ? "ml" : ingredient.unit;
      const quantity =
        scaled === null
          ? null
          : scaled * (ingredient.unit === "kg" || ingredient.unit === "l" ? 1000 : 1);
      const key =
        normalize(ingredient.name) + ":" + unit + ":" + (quantity === null ? "taste" : "number");
      const previous = items.get(key);
      if (previous && previous.quantity !== null && quantity !== null) {
        previous.quantity += quantity;
      } else if (!previous) {
        items.set(key, { name: ingredient.name, quantity, unit, checked: false });
      }
    }
  }
  return [...items.values()].sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
}
export function remainingSeconds(deadline: number, now: number): number {
  return Math.max(0, Math.ceil((deadline - now) / 1000));
}
export function clockLabel(seconds: number) {
  const value = Math.max(0, Math.floor(seconds));
  return `${Math.floor(value / 60)
    .toString()
    .padStart(2, "0")}:${(value % 60).toString().padStart(2, "0")}`;
}
