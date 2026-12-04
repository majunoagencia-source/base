import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { AuthChangeEvent, Session } from "@supabase/supabase-js";
import type { ReactNode } from "react";
import { Account } from "@/components/site/Account";
import { AuthProvider } from "@/lib/auth";
import { useAuth } from "@/lib/auth-context";
const mocks = vi.hoisted(() => ({
  getUser: vi.fn(),
  navigate: vi.fn(),
  roles: vi.fn(),
  subscribe: vi.fn(),
  updateUser: vi.fn(),
}));
vi.mock("@/lib/supabase/client", () => ({
  getSupabase: () => ({
    auth: {
      getUser: mocks.getUser,
      onAuthStateChange: mocks.subscribe,
      updateUser: mocks.updateUser,
    },
    from: () => ({ select: () => ({ eq: mocks.roles }) }),
  }),
}));
vi.mock("@tanstack/react-router", () => ({
  useNavigate: () => mocks.navigate,
  Link: ({ children }: { children: ReactNode }) => <a href="/conta">{children}</a>,
}));
let notify: (event: AuthChangeEvent, session: Session | null) => void;
const session = (id = "owner") => ({ user: { id } }) as Session;
function Probe() {
  const auth = useAuth();
  return (
    <>
      <output data-testid="state">
        {auth.user?.id ?? "visitor"}:{auth.roles.join(",")}:{String(!!auth.recoveryRequired)}
      </output>
      <button onClick={auth.finishRecovery}>Concluir</button>
    </>
  );
}
beforeEach(() => {
  mocks.getUser.mockResolvedValue({ data: { user: { id: "owner" } }, error: null });
  mocks.roles.mockResolvedValue({ data: [{ role: "admin" }], error: null });
  mocks.subscribe.mockImplementation((callback) => {
    notify = callback;
    return { data: { subscription: { unsubscribe: vi.fn() } } };
  });
});
afterEach(() => {
  cleanup();
  vi.resetAllMocks();
});
describe("session recovery across routes", () => {
  it("keeps the recovery event when the account page mounts later, and clears it on completion", async () => {
    const view = render(
      <AuthProvider>
        <Probe />
      </AuthProvider>,
    );
    await waitFor(() => expect(screen.getByTestId("state")).toHaveTextContent("owner:admin:false"));
    act(() => {
      notify("PASSWORD_RECOVERY", session());
    });
    await screen.findByText("Definir nova senha");
    view.rerender(
      <AuthProvider>
        <section>
          <Probe />
        </section>
      </AuthProvider>,
    );
    expect(screen.getByTestId("state")).toHaveTextContent("owner:admin:true");
    fireEvent.click(screen.getByText("Concluir"));
    expect(screen.queryByText("Definir nova senha")).not.toBeInTheDocument();
  });
  it("does not restore a stale user lookup after logout", async () => {
    let resolve!: (value: unknown) => void;
    mocks.getUser.mockImplementation(
      () =>
        new Promise((done) => {
          resolve = done;
        }),
    );
    render(
      <AuthProvider>
        <Probe />
      </AuthProvider>,
    );
    act(() => {
      notify("SIGNED_OUT", null);
    });
    await act(async () => {
      resolve({ data: { user: { id: "owner" } }, error: null });
    });
    expect(screen.getByTestId("state")).toHaveTextContent("visitor::false");
    expect(mocks.roles).not.toHaveBeenCalled();
  });
  it("clears recovery and permissions immediately when switching accounts", async () => {
    render(
      <AuthProvider>
        <Probe />
      </AuthProvider>,
    );
    await waitFor(() => expect(screen.getByTestId("state")).toHaveTextContent("owner:admin:false"));
    act(() => {
      notify("PASSWORD_RECOVERY", session());
    });
    await screen.findByText("Definir nova senha");
    mocks.getUser.mockResolvedValue({ data: { user: { id: "member" } }, error: null });
    mocks.roles.mockResolvedValue({ data: [], error: null });
    act(() => {
      notify("SIGNED_IN", session("member"));
    });
    expect(screen.getByTestId("state")).toHaveTextContent("visitor::false");
    await waitFor(() => expect(screen.getByTestId("state")).toHaveTextContent("member::false"));
    expect(screen.queryByText("Definir nova senha")).not.toBeInTheDocument();
  });
  it("opens the recovery form on a later account visit and checks confirmation before saving", async () => {
    mocks.updateUser.mockResolvedValue({ error: null });
    const view = render(
      <AuthProvider>
        <Probe />
      </AuthProvider>,
    );
    await waitFor(() => expect(screen.getByTestId("state")).toHaveTextContent("owner:admin:false"));
    act(() => {
      notify("PASSWORD_RECOVERY", session());
    });
    await screen.findByText("Definir nova senha");
    view.rerender(
      <AuthProvider>
        <Account />
      </AuthProvider>,
    );
    fireEvent.change(await screen.findByLabelText("Nova senha"), {
      target: { value: "new-password-123" },
    });
    fireEvent.change(screen.getByLabelText("Confirmar nova senha"), {
      target: { value: "wrong-password-456" },
    });
    fireEvent.click(screen.getByText("Salvar nova senha"));
    await screen.findByText("As senhas não coincidem.");
    expect(mocks.updateUser).not.toHaveBeenCalled();
    fireEvent.change(screen.getByLabelText("Confirmar nova senha"), {
      target: { value: "new-password-123" },
    });
    fireEvent.click(screen.getByText("Salvar nova senha"));
    await screen.findByText("Senha atualizada.");
    expect(mocks.updateUser).toHaveBeenCalledWith({ password: "new-password-123" });
    expect(screen.queryByText("Definir nova senha")).not.toBeInTheDocument();
  });
});
