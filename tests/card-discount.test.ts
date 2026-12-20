import { afterEach, expect, it, vi } from "vitest";
import { cardDiscount, discountFromPrices } from "../lib/card-discount";

afterEach(() => vi.unstubAllEnvs());

it("does not publish sample discounts", () => {
  vi.stubEnv("NODE_ENV", "production");
  expect(cardDiscount(123, 702)).toBeNull();
});

it("uses the same price pair for savings and percentage", () => {
  vi.stubEnv("NODE_ENV", "development");
  expect(cardDiscount(1, 702)).toEqual({ previous: 800, saving: 98, percent: 12, preview: true });
  expect(cardDiscount(2, 11355)).toEqual({ previous: 12000, saving: 645, percent: 5, preview: true });
  expect(cardDiscount(1, 950)?.percent).toBe(5);
  expect(cardDiscount(2, 900)?.percent).toBe(10);
});

it("recalculates savings on price changes and rounds only the displayed percentage", () => {
  vi.stubEnv("NODE_ENV", "development");
  expect(cardDiscount(1, 702.5)).toMatchObject({ previous: 800, saving: 97.5, percent: 12 });
  expect(cardDiscount(1, 720)).toMatchObject({ previous: 800, saving: 80, percent: 10 });
  expect(discountFromPrices(1000, 892.61)).toEqual({ previous: 1000, saving: 107.39, percent: 11 });
  expect(discountFromPrices(800, 800)).toBeNull();
  expect(discountFromPrices(800, 810)).toBeNull();
  expect(discountFromPrices(800, 799.99)).toBeNull();
  expect(discountFromPrices(800, 0.01)).toBeNull();
});

it("calculates savings in kuruş and ignores invalid or unchanged prices", () => {
  expect(discountFromPrices(13284.53, 12620.3)?.saving).toBe(664.23);
  for (const current of [0, -1, 100, 101, NaN, Infinity]) {
    expect(discountFromPrices(100, current)).toBeNull();
  }
});
