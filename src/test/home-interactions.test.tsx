import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { Home } from "@/components/site/Home";
import { articles } from "@/content/articles";
vi.mock("@tanstack/react-router", () => ({
  Link: ({ children, to }: { children: React.ReactNode; to: string }) => (
    <a href={to}>{children}</a>
  ),
}));
afterEach(cleanup);
describe("Interações da homepage", () => {
  it("troca a capa por controles manuais e permite voltar à abertura", () => {
    render(<Home />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      "O sabor começa no conhecimento.",
    );
    fireEvent.click(screen.getByRole("button", { name: "Próximo destaque" }));
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(articles[1]!.title);
    fireEvent.click(screen.getByRole("button", { name: "Destaque anterior" }));
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      "O sabor começa no conhecimento.",
    );
  });
  it("filtra matérias sem alterar a capa nem exibir resultados de outro assunto", () => {
    render(<Home />);
    const magazine = screen.getByRole("region", { name: "Para ler sem pressa." });
    fireEvent.click(screen.getByRole("button", { name: /^Ciência$/ }));
    expect(within(magazine).getAllByRole("article")).toHaveLength(1);
    expect(within(magazine).getByRole("heading", { level: 3 })).toHaveTextContent(
      articles[3]!.title,
    );
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      "O sabor começa no conhecimento.",
    );
  });
  it("pesquisa verbetes por texto e informa quando não há correspondência", () => {
    render(<Home />);
    const input = screen.getByRole("textbox", { name: "Pesquisar no dicionário da homepage" });
    fireEvent.change(input, { target: { value: "brunoise" } });
    const dictionary = screen.getByRole("region", { name: "O dicionário de quem cozinha." });
    expect(dictionary.querySelectorAll("details")).toHaveLength(1);
    expect(within(dictionary).getByText("Brunoise")).toBeInTheDocument();
    fireEvent.change(input, { target: { value: "zzzzzzzz" } });
    expect(within(dictionary).getByRole("status")).toHaveTextContent("Nenhum termo encontrado");
  });
  it("usa a capa real sem intro demonstrativa e não cria carrossel para uma única matéria", () => {
    render(
      <Home
        articles={[
          {
            ...articles[2]!,
            slug: "publicacao-real",
            title: "A nova matéria da BASE",
            author: "Autora real",
          },
        ]}
      />,
    );
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("A nova matéria da BASE");
    expect(screen.queryByRole("button", { name: "Próximo destaque" })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Uma boa leitura" })).not.toHaveAttribute(
      "href",
      "#revista",
    );
  });
});
