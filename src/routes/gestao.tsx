import { createFileRoute } from "@tanstack/react-router";
import { LearningAdmin } from "@/components/site/LearningAdmin";
export const Route = createFileRoute("/gestao")({
  head: () => ({
    meta: [
      { title: "Ensino e acervo — Gestão BASE" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: LearningAdmin,
});
