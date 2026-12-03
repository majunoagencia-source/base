import { createFileRoute } from "@tanstack/react-router";
import { culinaryCatalog } from "@/lib/culinary";
import { ShoppingList } from "@/components/site/ShoppingList";
export const Route = createFileRoute("/compras")({
  loader: culinaryCatalog,
  validateSearch: (s: Record<string, unknown>) => ({
    r: typeof s["r"] === "string" ? s["r"].slice(0, 4000) : "",
  }),
  head: () => ({
    meta: [{ title: "Lista de compras — BASE" }, { name: "robots", content: "noindex" }],
  }),
  component: ShoppingPage,
});
function ShoppingPage() {
  const catalog = Route.useLoaderData();
  return (
    <>
      <p role="status" className="editorial-wrap mt-5">
        {catalog.unavailable
          ? "Receitas ao vivo indisponíveis; lista limitada à edição de apresentação."
          : ""}
      </p>
      <ShoppingList recipes={catalog.recipes} initialRecipes={Route.useSearch().r} />
    </>
  );
}
