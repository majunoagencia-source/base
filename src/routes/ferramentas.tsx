import { createFileRoute } from "@tanstack/react-router";
import { Tools } from "@/components/site/Tools";
export const Route = createFileRoute("/ferramentas")({
  head: () => ({
    meta: [
      { title: "Ferramentas culinárias — BASE" },
      {
        name: "description",
        content:
          "Calculadoras de hidratação, porcentagem do padeiro, CMV, rendimento e fatores de preparo com fórmulas transparentes.",
      },
    ],
  }),
  component: Tools,
});
