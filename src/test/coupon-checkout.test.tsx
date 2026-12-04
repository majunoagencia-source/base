import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { CouponCheckout } from "@/components/site/CouponCheckout";
const mocks = vi.hoisted(() => ({ invoke: vi.fn() }));
vi.mock("@/lib/supabase/client", () => ({
  getSupabase: () => ({ functions: { invoke: mocks.invoke } }),
}));
afterEach(() => {
  cleanup();
  vi.resetAllMocks();
});
const planId = "00000000-0000-4000-a000-000000000010";
const data = {
  plan_id: planId,
  price_cents: 194,
  base_price_cents: 9700,
  discount_percent: 98,
  coupon_code: "VALIDA98",
  test_mode: false,
};
describe("Cupom no checkout", () => {
  it("shows the server discount and recurring terms before sending checkout", async () => {
    mocks.invoke.mockResolvedValue({ data, error: null });
    const checkout = vi.fn();
    render(
      <CouponCheckout
        planId={planId}
        interval="year"
        testMode={false}
        enabled
        busy={false}
        validationOnly
        checkout={checkout}
      />,
    );
    expect(screen.getByRole("button", { name: "Assinar com Mercado Pago" })).toBeDisabled();
    fireEvent.change(screen.getByLabelText("Cupom de desconto"), { target: { value: "valida98" } });
    fireEvent.click(screen.getByRole("button", { name: "Aplicar cupom" }));
    const pay = await screen.findByRole("button", { name: /Assinar por.*1,94/ });
    expect(screen.getByText(/também será cobrado nas renovações/)).toBeInTheDocument();
    expect(checkout).not.toHaveBeenCalled();
    fireEvent.click(pay);
    expect(checkout).toHaveBeenCalledWith({
      plan_id: planId,
      coupon_code: "VALIDA98",
      expected_price_cents: 194,
    });
    fireEvent.change(screen.getByLabelText("Cupom de desconto"), { target: { value: "OUTRO" } });
    expect(screen.getByRole("button", { name: "Assinar com Mercado Pago" })).toBeDisabled();
  });
  it("rejects a late response for a coupon that has already been changed", async () => {
    let resolve: (value: unknown) => void = () => {};
    mocks.invoke.mockImplementation(
      () =>
        new Promise((r) => {
          resolve = r;
        }),
    );
    render(
      <CouponCheckout
        planId={planId}
        interval="year"
        testMode={false}
        enabled
        busy={false}
        validationOnly={false}
        checkout={vi.fn()}
      />,
    );
    fireEvent.change(screen.getByLabelText("Cupom de desconto"), { target: { value: "VALIDA98" } });
    fireEvent.click(screen.getByRole("button", { name: "Aplicar cupom" }));
    fireEvent.change(screen.getByLabelText("Cupom de desconto"), { target: { value: "OUTRO" } });
    resolve({ data, error: null });
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Assinar com Mercado Pago" })).toBeDisabled(),
    );
    expect(screen.queryByText(/98% de desconto/)).not.toBeInTheDocument();
  });
});
