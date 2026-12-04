import { createFileRoute } from "@tanstack/react-router";
import { Account } from "@/components/site/Account";
export const Route = createFileRoute("/conta")({
  validateSearch: (search: Record<string, unknown>): { next?: "clube" | undefined } => ({
    next: search["next"] === "clube" ? ("clube" as const) : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Conta — BASE" },
      { name: "description", content: "Sua conta e caderno na BASE." },
      { property: "og:title", content: "Conta — BASE" },
      { property: "og:description", content: "Área de membros prevista." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AccountPage,
});

function AccountPage() {
  const { next } = Route.useSearch();
  return <Account next={next} />;
}
