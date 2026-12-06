import { afterEach, expect, it, vi } from "vitest";
import { fireEvent, render, screen, cleanup } from "@testing-library/react";
import { PortalRail, ShowcaseCard } from "@/components/home/PortalHome";
import { safePortalImage, safePortalLink, defaultPortalSettings } from "@/lib/portal";
import type { Showcase } from "@/lib/portal";
vi.mock("@/components/site/Header", () => ({ Header: () => null }));
vi.mock("@/components/site/Footer", () => ({ Footer: () => null }));
vi.mock("@/components/base-recipe-library", () => ({ RecipeLibrary: () => null }));
afterEach(cleanup);
const item: Showcase = {
  id: "a3000000-0000-4000-8000-000000000001",
  kind: "course",
  slug: "exemplo",
  title: "Gastronomia funcional",
  subtitle: "Academia BASE",
  description: "Curso ilustrativo para apresentar o catálogo.",
  image: "/base/course.jpg",
  href: "",
  position: 0,
  published: true,
  demonstration: true,
  hours: 12,
  price_cents: 9700,
  location: "",
};
it("shows a transparent demo, with no invented rating or purchase link", () => {
  HTMLDialogElement.prototype.showModal = vi.fn();
  render(<ShowcaseCard item={item} />);
  expect(screen.getByText("Sem avaliações")).toBeInTheDocument();
  expect(screen.getByText("12 h ilustrativas")).toBeInTheDocument();
  expect(screen.queryByRole("link", { name: /Comprar/ })).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: /Gastronomia funcional/ }));
  expect(HTMLDialogElement.prototype.showModal).toHaveBeenCalled();
});
it("labels affiliate links and opens only validated partner addresses", () => {
  render(
    <ShowcaseCard
      item={{ ...item, kind: "product", demonstration: false, href: "https://meli.la/example" }}
    />,
  );
  const link = screen.getByRole("link");
  expect(link).toHaveAttribute("rel", "sponsored noopener noreferrer");
  expect(screen.getByText(/Link de afiliado/)).toBeInTheDocument();
});
it("rejects unsafe media and destinations", () => {
  expect(safePortalLink("javascript:alert(1)")).toBeNull();
  expect(safePortalLink("//evil.example")).toBeNull();
  expect(safePortalLink("https://mercadolivre.com.br.evil.example/item", true)).toBeNull();
  expect(safePortalLink("/cursos/real-course")).toBe("/cursos/real-course");
  expect(safePortalImage("https://evil.example/pixel")).toBe("/base/course.jpg");
  expect(defaultPortalSettings.show_shop).toBe(true);
});
it("offers keyboard accessible horizontal rails", () => {
  render(
    <PortalRail title="Cursos" label="Academia">
      {[<div key="a">Curso A</div>, <div key="b">Curso B</div>]}
    </PortalRail>,
  );
  expect(screen.getByRole("region", { name: "Academia" })).toHaveAttribute("tabindex", "0");
  expect(screen.getByRole("button", { name: "Avançar em Academia" })).toBeInTheDocument();
});

it("explains product previews without claiming course hours or an available offer", () => {
  render(<ShowcaseCard item={{ ...item, kind: "product" }} />);
  expect(screen.getByText(/Produto demonstrativo da curadoria/)).toBeInTheDocument();
  expect(screen.queryByText(/carga horária e valor são ilustrativos/)).not.toBeInTheDocument();
});
