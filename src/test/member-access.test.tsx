import { hasPaidAccess } from "@/lib/membership";
import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemberAccess } from "@/components/site/MemberAccess";
const mocks = vi.hoisted(() => ({
  navigate: vi.fn(),
  stalled: false,
  result: { data: [] as Array<{ status: string; current_period_end: string }>, error: null },
}));
vi.mock("@tanstack/react-router", () => ({
  useNavigate: () => mocks.navigate,
  Link: ({ children }: { children: React.ReactNode }) => <a>{children}</a>,
}));
vi.mock("@/lib/supabase/client", () => ({
  getSupabase: () => ({
    from: () => ({
      select: () => ({
        eq: () => ({
          abortSignal: () =>
            mocks.stalled ? new Promise(() => {}) : Promise.resolve(mocks.result),
        }),
      }),
    }),
  }),
}));
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  mocks.stalled = false;
  mocks.navigate.mockReset();
  mocks.result.data = [];
});
describe("Entrega do acesso", () => {
  it("recovers from an unresponsive lookup and lets the member retry", async () => {
    vi.useFakeTimers();
    mocks.stalled = true;
    render(<MemberAccess userId="member" />);
    expect(screen.getByRole("button", { name: "Atualizar acesso" })).toBeDisabled();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(15000);
    });
    expect(screen.getByRole("status")).toHaveTextContent("Não foi possível consultar");
    expect(screen.getByRole("button", { name: "Atualizar acesso" })).toBeEnabled();
    mocks.stalled = false;
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Atualizar acesso" }));
    });
    expect(screen.getByRole("status")).toHaveTextContent("Nenhuma assinatura paga ativa");
    expect(mocks.navigate).not.toHaveBeenCalled();
  });
  it("requires a paid active period, not an authorized or expired subscription", () => {
    const future = new Date(Date.now() + 100000).toISOString();
    expect(hasPaidAccess([{ status: "authorized", current_period_end: future }])).toBe(false);
    expect(hasPaidAccess([{ status: "active", current_period_end: "2000-01-01T00:00:00Z" }])).toBe(
      false,
    );
    expect(hasPaidAccess([{ status: "active", current_period_end: future }])).toBe(true);
  });
  it("a payment return alone never grants access or redirects", async () => {
    render(<MemberAccess userId="member" paymentReturn />);
    await screen.findByText(/O acesso será liberado quando/);
    expect(mocks.navigate).not.toHaveBeenCalled();
  });
  it("returns to the member space only after the database confirms paid access", async () => {
    mocks.result.data = [
      { status: "active", current_period_end: new Date(Date.now() + 100000).toISOString() },
    ];
    render(<MemberAccess userId="member" paymentReturn />);
    await waitFor(() =>
      expect(mocks.navigate).toHaveBeenCalledWith({ to: "/conta", replace: true }),
    );
  });
});
