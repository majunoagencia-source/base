import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { MemberAcademy } from "@/components/academy/MemberAcademy";
const fixture = vi.hoisted(() => ({ paid: false }));
vi.mock("@tanstack/react-router", () => ({
  Link: ({ children }: { children: ReactNode }) => <a>{children}</a>,
}));
vi.mock("@/lib/supabase/client", () => ({
  getSupabase: () => ({
    from: (table: string) => {
      const query = {
        select: () => query,
        eq: () => query,
        order: () => query,
        then: (resolve: (value: unknown) => unknown) =>
          Promise.resolve(
            resolve({
              error: null,
              data:
                table === "subscriptions"
                  ? fixture.paid
                    ? [{ status: "active", current_period_end: "2099-01-01T00:00:00Z" }]
                    : []
                  : table === "courses"
                    ? [
                        {
                          id: "00000000-0000-4000-a000-000000000010",
                          title: "Curso incluído",
                          slug: "curso-incluido",
                        },
                      ]
                    : [],
            }),
          ),
      };
      return query;
    },
  }),
}));
afterEach(() => {
  cleanup();
  fixture.paid = false;
});
describe("Cursos entregues na assinatura", () => {
  it("includes published premium courses without requiring existing lesson progress", async () => {
    fixture.paid = true;
    render(<MemberAcademy userId="member" />);
    expect(await screen.findByText("Curso incluído")).toBeInTheDocument();
    expect(screen.getByText(/0 aulas disponíveis concluídas/)).toBeInTheDocument();
  });
  it("does not label premium courses as delivered to an unpaid member", async () => {
    render(<MemberAcademy userId="member" />);
    await screen.findByText("Você ainda não registrou atividade em cursos.");
    expect(screen.queryByText("Curso incluído")).not.toBeInTheDocument();
  });
});
