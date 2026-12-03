import type { ReactNode } from "react";

export function DemoNotice({ children }: { children?: ReactNode }) {
  return (
    <p className="border-l-2 border-gold bg-muted px-4 py-3 text-sm text-muted-foreground">
      {children ?? "Conteúdo demonstrativo da edição de apresentação da BASE."}
    </p>
  );
}
