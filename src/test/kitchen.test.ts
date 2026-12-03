import { describe, expect, it } from "vitest";
import { calculateTool } from "@/lib/calculators";
import { parseSelections, makeShoppingList, remainingSeconds, clockLabel } from "@/lib/kitchen";
describe("Ferramentas culinárias", () => {
  it("calcula hidratação e porcentagem pela farinha, não pelo peso total", () => {
    expect(calculateTool("hydration", 700, 1000)).toBe(70);
    expect(calculateTool("baker", 20, 1000)).toBe(2);
  });
  it("distingue meta de CMV de margem líquida e calcula fatores", () => {
    expect(calculateTool("cmv", 300, 1000)).toBe(30);
    expect(calculateTool("price", 9, 30)).toBe(30);
    expect(calculateTool("yield", 800, 1000)).toBe(80);
    expect(calculateTool("correction", 1000, 800)).toBe(1.25);
    expect(calculateTool("cooking", 240, 100)).toBe(2.4);
    expect(calculateTool("density", 100, 0.9)).toBe(90);
  });
  it("recusa zero no divisor, dados não finitos e fatores incompatíveis", () => {
    expect(() => calculateTool("price", 9, 0)).toThrow();
    expect(() => calculateTool("price", 9, 101)).toThrow();
    expect(() => calculateTool("correction", 800, 1000)).toThrow();
    expect(() => calculateTool("yield", 1000, 800)).toThrow();
    expect(() => calculateTool("density", Infinity, 1)).toThrow();
  });
});
describe("Compras e cronômetros", () => {
  const slug = "pao-de-queijo-de-polvilho-escaldado";
  it("limita receitas e porções e ignora entradas inexistentes", () => {
    expect(parseSelections(`${slug}:4,../admin:4,${slug}:100`)).toEqual([{ slug, servings: 4 }]);
    expect(parseSelections(Array(30).fill(`${slug}:4`).join(",")).length).toBe(20);
  });
  it("agrupa receitas repetidas e mantém ingredientes conforme necessário sem escala", () => {
    const list = makeShoppingList([
      { slug, servings: 4 },
      { slug, servings: 4 },
    ]);
    expect(list.find((i) => i.name === "polvilho doce")?.quantity).toBe(500);
    expect(list.filter((i) => i.quantity === null)).toHaveLength(1);
    expect(list.find((i) => i.name === "leite integral")).toMatchObject({
      quantity: 480,
      unit: "ml",
    });
  });
  it("recalcula pelo prazo absoluto depois de suspender a aba", () => {
    expect(remainingSeconds(61_000, 0)).toBe(61);
    expect(remainingSeconds(61_000, 60_500)).toBe(1);
    expect(remainingSeconds(61_000, 70_000)).toBe(0);
    expect(clockLabel(61)).toBe("01:01");
  });
});
