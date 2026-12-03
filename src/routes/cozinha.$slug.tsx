import { createFileRoute, notFound } from "@tanstack/react-router";
import { resolveRecipe } from "@/lib/culinary";
import { KitchenMode } from "@/components/site/KitchenMode";
export const Route = createFileRoute("/cozinha/$slug")({
  loader: async ({ params }) => {
    const recipe = await resolveRecipe(params.slug);
    if (!recipe) {
      throw notFound();
    }
    return recipe;
  },
  head: () => ({
    meta: [{ title: "Modo Cozinha — BASE" }, { name: "robots", content: "noindex" }],
  }),
  component: KitchenPage,
});
function KitchenPage() {
  return <KitchenMode recipe={Route.useLoaderData()} />;
}
