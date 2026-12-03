import { describe, expect, it } from "vitest";
import { clampServings, formatQuantity, scaleQuantity } from "@/lib/scale";

const g = { id: "a", quantity: 250, unit: "g", name: "polvilho" };
describe("ajuste de porções", () => {
  it("dobra quantidades ao dobrar porções", () => {
    expect(scaleQuantity(g, 4, 8)).toBe(500);
  });
  it("reduz proporcionalmente", () => {
    expect(scaleQuantity(g, 4, 1)).toBe(63);
  });
  it("ingredientes 'a gosto' não escalam", () => {
    expect(scaleQuantity({ id: "s", quantity: null, unit: "", name: "sal" }, 4, 8)).toBeNull();
  });
  it("ovos arredondam para meia unidade, nunca zero", () => {
    const ovos = { id: "o", quantity: 2, unit: "un", name: "ovos" };
    expect(scaleQuantity(ovos, 4, 3)).toBe(1.5);
    expect(scaleQuantity(ovos, 4, 1)).toBe(0.5);
  });
  it("limita porções entre 1 e 24", () => {
    expect(clampServings(0)).toBe(1);
    expect(clampServings(99)).toBe(24);
  });
  it("formata em pt-BR", () => {
    expect(formatQuantity(1.5, "un")).toBe("1,5");
    expect(formatQuantity(62.5, "g")).toBe("62,5 g");
  });
});
