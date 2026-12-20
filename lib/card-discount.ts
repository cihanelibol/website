// Only verified previous prices belong here. The current price always comes from the catalogue.
const previousPrices = new Map<number, number>();

export function discountFromPrices(previous: number, current: number) {
  const before = Math.round(previous * 100);
  const now = Math.round(current * 100);
  if (!Number.isSafeInteger(before) || !Number.isSafeInteger(now) || now <= 0 || before <= now) return null;
  const saving = before - now;
  const percent = Math.round(100 * saving / before);
  if (percent === 0 || percent === 100) return null;
  return {
    previous: before / 100,
    saving: saving / 100,
    percent,
  };
}

export function cardDiscount(id: number, current: number) {
  const reference = previousPrices.get(id);
  if (reference !== undefined) {
    const discount = discountFromPrices(reference, current);
    return discount && { ...discount, preview: false };
  }
  if (process.env.NODE_ENV !== "development" || !(current > 0)) return null;

  // Development preview only. Prefer the next round amount when it's close.
  const step = 10 ** Math.min(3, Math.floor(Math.log10(current)));
  const rounded = Math.ceil(current / step) * step;
  const rate = 1 - current / rounded;
  const previous = rate >= 0.05 && rate <= 0.125 ? rounded : current / (id % 2 ? 0.95 : 0.9);
  const discount = discountFromPrices(previous, current);
  return discount && { ...discount, preview: true };
}
