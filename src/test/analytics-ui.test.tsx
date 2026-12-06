import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { VisitAnalytics } from "@/components/site/VisitAnalytics";
import { AnalyticsDashboard } from "@/components/admin/AnalyticsDashboard";
import { AuthContext } from "@/lib/auth-context";
const mocks = vi.hoisted(() => ({ invoke: vi.fn(), rpc: vi.fn() }));
vi.mock("@/lib/supabase/client", () => ({
  getSupabase: () => ({ functions: { invoke: mocks.invoke }, rpc: mocks.rpc }),
}));
afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.useRealTimers();
  vi.resetAllMocks();
});
function tracker(roles: "admin"[] = []) {
  return (
    <AuthContext.Provider value={{ user: null, roles, loading: false, error: "" }}>
      <VisitAnalytics pathname="/" />
    </AuthContext.Provider>
  );
}
it("requires opt-in and sends a minimal event, never name or full URL", async () => {
  vi.useFakeTimers();
  mocks.invoke.mockResolvedValue({ data: { recorded: true }, error: null });
  render(tracker());
  await act(async () => {
    await vi.advanceTimersByTimeAsync(1000);
  });
  expect(mocks.invoke).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Permitir estatísticas" }));
  await act(async () => {
    await vi.advanceTimersByTimeAsync(1000);
  });
  expect(mocks.invoke).toHaveBeenCalledTimes(1);
  expect(mocks.invoke.mock.calls[0]![1].body).toEqual({
    id: expect.any(String),
    visitor: expect.any(String),
    session: expect.any(String),
    path: "/",
    source: "direct",
    consent: true,
  });
  fireEvent.click(screen.getByRole("button", { name: "Privacidade" }));
  fireEvent.click(screen.getByRole("button", { name: "Recusar estatísticas" }));
  await act(async () => {
    await vi.advanceTimersByTimeAsync(2000);
  });
  expect(mocks.invoke).toHaveBeenCalledTimes(1);
});
it("excludes staff without showing a consent prompt", () => {
  render(tracker(["admin"]));
  expect(screen.queryByRole("button", { name: "Permitir estatísticas" })).not.toBeInTheDocument();
  expect(mocks.invoke).not.toHaveBeenCalled();
});
it("shows a real empty report, not made-up visits", async () => {
  const data = {
    started_at: "2026-12-06T11:00:00Z",
    generated_at: "2026-12-06T11:00:01Z",
    days: 30,
    periods: [1, 7, 30].map((days) => ({ days, visits: 0, visitors: 0, views: 0 })),
    daily: [],
    pages: [],
    sources: [],
  };
  mocks.rpc.mockReturnValue({ abortSignal: () => Promise.resolve({ data, error: null }) });
  render(<AnalyticsDashboard />);
  expect(await screen.findByText(/Nenhuma visita registrada neste período/)).toBeInTheDocument();
  expect(mocks.rpc).toHaveBeenCalledWith("analytics_report", { p_days: 30 });
  fireEvent.change(screen.getByLabelText("Detalhar período"), { target: { value: "7" } });
  expect(mocks.rpc).toHaveBeenLastCalledWith("analytics_report", { p_days: 7 });
});
it("shows error and unknown totals instead of zero on failure", async () => {
  mocks.rpc.mockReturnValue({
    abortSignal: () => Promise.resolve({ data: null, error: new Error("offline") }),
  });
  render(<AnalyticsDashboard />);
  expect(await screen.findByRole("alert")).toHaveTextContent("Não foi possível consultar");
  expect(screen.getAllByText("—")).toHaveLength(3);
});
