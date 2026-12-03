import { describe, expect, it } from "vitest";
import { scaledQuantity, secondsRemaining } from "./recipes";
describe("recipe scaling", () => {
  it("scales quantity in both directions", () => {
    expect(scaledQuantity(400, 8, 4)).toBe("800");
    expect(scaledQuantity(400, 2, 4)).toBe("200");
  });
  it("leaves quantities to taste unchanged", () => {
    expect(scaledQuantity(null, 8, 4)).toBe("");
  });
  it("rejects invalid yield", () => {
    expect(() => scaledQuantity(400, 2, 0)).toThrow(RangeError);
  });
});
describe("kitchen timer", () => {
  it("rounds up and never goes below zero", () => {
    expect(secondsRemaining(2000, 1001)).toBe(1);
    expect(secondsRemaining(2000, 3000)).toBe(0);
  });
});
