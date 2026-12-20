export type Quote = {
  at: number;
  price: number;
  stock: boolean;
  shipping?: number;
  manual?: boolean;
  own?: number;
  changedAt?: number;
};
export type Listing = {
  id: number;
  barcode: string;
  url: string;
  history: Quote[];
  reference?: { date: string; price: number; stock: boolean };
  checked?: number;
  failed?: boolean;
};
export const seeds: Listing[] = [
  {
    id: 3751296,
    barcode: "4001942445214",
    url: "https://vizvizpetclub.com/urun/sera-immunpro-mini-nature-250-ml/",
    reference: { date: "20.12.2026", price: 930, stock: true },
    history: [],
  },
  {
    id: 3751296,
    barcode: "4001942445214",
    url: "https://ozelyem.com/sera-immun-pro-nature-mini-granul-yem-250-ml",
    reference: { date: "20.12.2026", price: 730, stock: false },
    history: [],
  },
  {
    id: 3631840,
    barcode: "000116043601",
    url: "https://setaspetmarket.com/seachem-prime-250-ml-su-duzenleyici",
    reference: { date: "20.12.2026", price: 720, stock: true },
    history: [],
  },
  {
    id: 3631840,
    barcode: "000116043601",
    url: "https://www.akvaryem.com.tr/urun/seachem-prime-250ml",
    history: [],
  },
  {
    id: 3631840,
    barcode: "000116043601",
    url: "https://www.akvaryumexpress.com/seachem-prime-250-ml-su-duzenleyici",
    history: [],
  },
  {
    id: 3631840,
    barcode: "000116043601",
    url: "https://cukurovapet.com.tr/urun/seachem-prime-su-duzenleyici-250-ml-5724",
    history: [],
  },
];
const allowed = new Set([...seeds.map((x) => new URL(x.url).hostname), "teleskoppet.com"]);
export function secureUrl(input: string) {
  try {
    const u = new URL(input);
    if (
      u.protocol === "https:" &&
      !u.username &&
      !u.password &&
      !u.port &&
      u.hostname.includes(".") &&
      input.length < 500
    ) {
      u.hash = "";
      return u;
    }
  } catch {}
}
export function automatic(input: string) {
  const u = secureUrl(input);
  return !!u && allowed.has(u.hostname);
}
export function fresh(at: number, hours = 72, now = Date.now()) {
  return at <= now && now - at <= hours * 3600000;
}
export function comparable(row: Listing, barcode: string | null, now = Date.now()) {
  const q = row.history[0];
  return !!(barcode && barcode === row.barcode && !row.failed && q?.stock && q.price > 0 && fresh(q.at, 72, now));
}
export function median(prices: number[]) {
  const sorted = [...prices].sort((a, b) => a - b);
  if (!sorted.length) return null;
  return (sorted[Math.floor(sorted.length / 2)] + sorted[Math.floor((sorted.length - 1) / 2)]) / 2;
}
export function parseQuote(html: string, barcode: string) {
  if (!/^\d{8,14}$/.test(barcode)) return;
  for (const match of html.matchAll(
    /<script\b[^>]*\btype=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi,
  )) {
    try {
      const root = JSON.parse(match[1]);
      for (const product of [root].flat().flatMap((x) => x?.["@graph"] ?? [x])) {
        if (product?.["@type"] !== "Product") continue;
        if (!["gtin", "gtin8", "gtin12", "gtin13", "gtin14"].some((k) => String(product[k]) === barcode)) continue;
        const offers = [product.offers].flat();
        if (offers.length !== 1) continue;
        const o = offers[0],
          price = Number(o?.price),
          availability = String(o?.availability).split("/").pop();
        if (
          o?.["@type"] === "Offer" &&
          o.priceCurrency === "TRY" &&
          price > 0 &&
          price < 10000000 &&
          ["InStock", "OutOfStock"].includes(availability ?? "")
        )
          return { price, stock: availability === "InStock" };
      }
    } catch {
      continue;
    }
  }
}
