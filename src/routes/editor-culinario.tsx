import { createFileRoute } from "@tanstack/react-router";
import { CulinaryAdmin } from "@/components/site/CulinaryAdmin";
export const Route = createFileRoute("/editor-culinario")({
  head: () => ({
    meta: [
      { title: "Receitas e dicionário — Gestão BASE" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: CulinaryAdmin,
});
