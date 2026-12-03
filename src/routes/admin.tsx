import { createFileRoute } from "@tanstack/react-router";
import { EditorialAdmin } from "@/components/site/EditorialAdmin";
export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [{ title: "Painel editorial — BASE" }, { name: "robots", content: "noindex,nofollow" }],
  }),
  component: EditorialAdmin,
});
