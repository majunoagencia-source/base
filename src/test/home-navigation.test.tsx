import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import type { ComponentType, ReactNode } from "react";
import { defaultPortalSettings } from "@/lib/portal";
vi.mock("@tanstack/react-router", () => ({
  createFileRoute: () => (options: unknown) => ({
    options,
    useLoaderData: () => ({
      editorial: { articles: [], featured: [], unavailable: false },
      culinary: { recipes: [], terms: [], unavailable: false },
      portal: {
        items: Array.from({ length: 6 }, (_, i) => ({
          id: String(i),
          kind: "course",
          slug: "curso-" + i,
          title: "Curso demonstrativo " + i,
          subtitle: "Academia BASE",
          description: "Apresentação ilustrativa.",
          image: "/base/course.jpg",
          href: "",
          position: i,
          published: true,
          demonstration: true,
          hours: 12,
          price_cents: 9700,
          location: "",
        })),
        settings: { ...defaultPortalSettings, autoplay: false },
        unavailable: false,
      },
    }),
  }),
  Link: ({
    to,
    params,
    children,
    activeProps: _,
    ...props
  }: {
    to: string;
    params?: { slug: string };
    children: ReactNode;
    activeProps?: unknown;
  }) => (
    <a href={params ? to.replace("$slug", params.slug) : to} {...props}>
      {children}
    </a>
  ),
}));
vi.mock("@/components/base-recipe-library", () => ({
  RecipeLibrary: () => <p>Caderno inicial</p>,
}));
import { Route } from "@/routes/index";
afterEach(cleanup);
describe("Homepage navigation and honest course catalog", () => {
  it("links to real sections, shop and professionals and closes the mobile menu", () => {
    const Home = Route.options.component as ComponentType;
    render(<Home />);
    const nav = screen.getByRole("navigation", { name: "Seções principais" });
    expect(within(nav).getByRole("link", { name: "Academia" })).toHaveAttribute(
      "href",
      "/secao/academia",
    );
    expect(within(nav).getByRole("link", { name: "Seleção BASE · loja" })).toHaveAttribute(
      "href",
      "/selecao",
    );
    fireEvent.click(screen.getByRole("button", { name: "Abrir menu" }));
    const mobile = screen.getByRole("navigation", { name: "Menu" });
    const academy = within(mobile).getByRole("link", { name: "Academia" });
    academy.addEventListener("click", (e) => e.preventDefault());
    fireEvent.click(academy);
    expect(screen.queryByRole("navigation", { name: "Menu" })).not.toBeInTheDocument();
  });
  it("shows six labeled sample courses without fabricated reviews or enrollment", () => {
    const Home = Route.options.component as ComponentType;
    render(<Home />);
    expect(screen.getAllByText("Demonstração", { exact: true })).toHaveLength(6);
    expect(screen.getAllByText("Sem avaliações")).toHaveLength(6);
    expect(screen.getByText(/Cards demonstrativos identificados/)).toBeInTheDocument();
    expect(screen.queryByText(/4,9/)).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Achados da cozinha/ })).toHaveAttribute(
      "href",
      "/selecao",
    );
  });
});
