import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { Route } from "@/routes/clube";
import { AuthContext } from "@/lib/auth-context";
const mocks = vi.hoisted(() => ({ invoke: vi.fn() }));
vi.mock("@/lib/supabase/client", () => ({
  getSupabase: () => ({
    functions: { invoke: mocks.invoke },
    from: () => ({
      select: () => ({ eq: () => ({ order: () => Promise.resolve({ data: [], error: null }) }) }),
    }),
  }),
}));
vi.mock("@tanstack/react-router", () => ({
  createFileRoute: () => (config: object) => ({
    ...config,
    useSearch: () => ({}),
    useLoaderData: () => [
      {
        id: "00000000-0000-4000-a000-000000000010",
        name: "Clube BASE Anual",
        interval: "year",
        price_cents: 9700,
        benefits: [],
      },
    ],
  }),
  Link: ({ children }: { children: React.ReactNode }) => <a>{children}</a>,
}));
vi.mock("@/components/site/PixCheckout", () => ({
  PixHistory: () => null,
  PixCheckout: () => null,
}));
vi.mock("@/components/site/PurchaseCheckout", () => ({
  PurchaseCheckout: () => <p>Checkout liberado</p>,
}));
vi.mock("@/components/site/CouponCheckout", () => ({ CouponCheckout: () => null }));
const user = { id: "00000000-0000-4000-a000-000000000001", email: "owner@example.invalid" };
function page() {
  const Component = (Route as unknown as { component: React.ComponentType }).component;
  return (
    <AuthContext.Provider value={{ user: user as never, roles: [], loading: false, error: "" }}>
      <Component />
    </AuthContext.Provider>
  );
}
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.resetAllMocks();
});
it("sai do carregamento em falha e permite tentar novamente sem cobrar", async () => {
  mocks.invoke.mockResolvedValueOnce({ error: new Error("offline") });
  render(page());
  fireEvent.click(await screen.findByRole("button", { name: "Tentar conferir novamente" }));
  expect(mocks.invoke.mock.calls.every(([path]) => path === "base-billing/status")).toBe(true);
});
it("interrompe espera indefinida e ignora resposta antiga após timeout", async () => {
  vi.useFakeTimers();
  let resolve!: (value: unknown) => void;
  mocks.invoke.mockImplementation(
    () =>
      new Promise((r) => {
        resolve = r;
      }),
  );
  render(page());
  await act(async () => {
    await vi.advanceTimersByTimeAsync(20001);
  });
  expect(screen.getByRole("button", { name: "Tentar conferir novamente" })).toBeInTheDocument();
  expect(screen.queryByText("Conferindo sua conta e o valor da compra…")).not.toBeInTheDocument();
  await act(async () => {
    resolve({ data: { configured: true, test_mode: false, purchase_enabled: true }, error: null });
  });
  expect(screen.queryByText("Checkout liberado")).not.toBeInTheDocument();
  expect(mocks.invoke.mock.calls.every(([path]) => path === "base-billing/status")).toBe(true);
});
