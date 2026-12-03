import type { Ingredient } from "@/content/types";

const COUNT_UNITS = new Set(["un"]);

/** Escala a quantidade; null permanece null. Unidades contáveis arredondam para 0,5. */
export function scaleQuantity(ing: Ingredient, base: number, target: number): number | null {
  if (ing.scalable === false || ing.quantity === null || base <= 0) {
    return ing.quantity;
  }
  const raw = (ing.quantity * target) / base;
  if (raw === 0) {
    return 0;
  }
  if (COUNT_UNITS.has(ing.unit)) {
    return Math.max(0.5, Math.round(raw * 2) / 2);
  }
  if (raw >= 10) {
    return Math.round(raw);
  }
  return Math.round(raw * 10) / 10;
}

export function formatQuantity(q: number | null, unit: string): string {
  if (q === null) {
    return "";
  }
  const n = q.toLocaleString("pt-BR", { maximumFractionDigits: 1 });
  return unit === "un" ? n : `${n} ${unit}`;
}

export const SERVINGS_MIN = 1;
export const SERVINGS_MAX = 24;
export function clampServings(n: number): number {
  if (!Number.isFinite(n)) {
    return SERVINGS_MIN;
  }
  return Math.min(SERVINGS_MAX, Math.max(SERVINGS_MIN, Math.round(n)));
}
