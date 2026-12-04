import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { Account } from "@/components/site/Account";
import { AuthContext } from "@/lib/auth-context";
import { PurchaseCheckout } from "@/components/site/PurchaseCheckout";
const mocks = vi.hoisted(() => ({ signup: vi.fn(), resend: vi.fn(), invoke: vi.fn() }));
vi.mock("@/lib/supabase/client", () => ({
  getSupabase: () => ({
    auth: { signUp: mocks.signup, resend: mocks.resend },
    functions: { invoke: mocks.invoke },
  }),
}));
vi.mock("@tanstack/react-router", () => ({
  Link: ({ children }: { children: React.ReactNode }) => <a>{children}</a>,
}));
vi.mock("@/components/site/MemberAccess", () => ({ MemberAccess: () => null }));
vi.mock("@/components/academy/MemberAcademy", () => ({ MemberAcademy: () => null }));
afterEach(() => {
  cleanup();
  vi.resetAllMocks();
  sessionStorage.clear();
});
describe("Cadastro e compra sem cadastro prévio", () => {
  it("apresenta confirmação destacada e impede repetir cadastro sem aviso", async () => {
    mocks.signup.mockResolvedValue({ data: { user: { id: "new" }, session: null }, error: null });
    render(
      <AuthContext.Provider value={{ user: null, roles: [], loading: false, error: "" }}>
        <Account />
      </AuthContext.Provider>,
    );
    fireEvent.click(screen.getByRole("button", { name: /^Criar conta gratuita$/ }));
    fireEvent.change(screen.getByLabelText("Seu nome"), { target: { value: "Maria Cozinha" } });
    fireEvent.change(screen.getByLabelText("E-mail"), {
      target: { value: "maria@example.invalid" },
    });
    fireEvent.change(screen.getByLabelText("Senha"), { target: { value: "StrongPassword123!" } });
    fireEvent.submit(screen.getByLabelText("Senha").closest("form")!);
    expect(
      await screen.findByRole("heading", { name: "Confira sua caixa de entrada." }),
    ).toBeInTheDocument();
    expect(screen.getByText("maria@example.invalid")).toBeInTheDocument();
    expect(screen.queryByLabelText("Senha")).not.toBeInTheDocument();
    expect(mocks.signup).toHaveBeenCalledWith(
      expect.objectContaining({
        options: {
          data: { display_name: "Maria Cozinha" },
          emailRedirectTo: "https://basegastronomia.com.br/conta",
        },
      }),
    );
    fireEvent.click(screen.getByRole("button", { name: "Reenviar confirmação" }));
    expect(mocks.resend).not.toHaveBeenCalled();
    expect(screen.getByText(/Aguarde um minuto/)).toBeInTheDocument();
  });
  it("cupom altera o total e editar o e-mail invalida a cotação", async () => {
    const id = "00000000-0000-4000-a000-000000000010";
    mocks.invoke.mockResolvedValue({
      data: {
        plan_id: id,
        price_cents: 194,
        base_price_cents: 9700,
        coupon_code: "FIXTURE98",
        test_mode: false,
      },
      error: null,
    });
    render(
      <PurchaseCheckout planId={id} priceCents={9700} enabled cardKey={null} testMode={false} />,
    );
    fireEvent.change(screen.getByLabelText("Seu nome"), { target: { value: "Maria Cozinha" } });
    fireEvent.change(screen.getByLabelText("E-mail para receber o acesso"), {
      target: { value: "maria@example.invalid" },
    });
    fireEvent.change(screen.getByLabelText("Confirme seu e-mail"), {
      target: { value: "maria@example.invalid" },
    });
    fireEvent.change(screen.getByLabelText(/Cupom de desconto/), {
      target: { value: "FIXTURE98" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Conferir desconto e continuar" }));
    await screen.findByText(/FIXTURE98 aplicado/);
    expect(screen.getByRole("button", { name: /Gerar Pix de R\$.*1,94/ })).toBeInTheDocument();
    expect(mocks.signup).not.toHaveBeenCalled();
    expect(mocks.invoke).toHaveBeenCalledWith("base-billing/purchase-quote", expect.anything());
    fireEvent.change(screen.getByLabelText("E-mail para receber o acesso"), {
      target: { value: "outro@example.invalid" },
    });
    await waitFor(() =>
      expect(screen.queryByRole("button", { name: /Gerar Pix de/ })).not.toBeInTheDocument(),
    );
  });
  it("não habilita pagamento quando entrega por e-mail ainda não foi configurada", () => {
    render(
      <PurchaseCheckout
        planId="00000000-0000-4000-a000-000000000010"
        priceCents={9700}
        enabled={false}
        cardKey={null}
        testMode={false}
      />,
    );
    expect(screen.getByRole("button", { name: "Conferir desconto e continuar" })).toBeDisabled();
    expect(mocks.invoke).not.toHaveBeenCalled();
    expect(mocks.signup).not.toHaveBeenCalled();
  });
});
