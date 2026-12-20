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
const allowed = new Set([
  ...seeds.map((x) => new URL(x.url).hostname),
  "teleskoppet.com",
  "www.ozelyem.com",
  "www.hepsiburada.com",
  "www.trendyol.com",
  "www.n11.com",
]);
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
  if (!u || !allowed.has(u.hostname)) return false;
  if (u.hostname === "www.hepsiburada.com") return /-p(?:m)?-[a-z0-9]+$/i.test(u.pathname);
  if (u.hostname === "www.trendyol.com") return /-p-\d+$/.test(u.pathname);
  if (u.hostname === "www.n11.com") return /^\/urun\/.+/.test(u.pathname);
  return true;
}
export function fresh(at: number, hours = 72, now = Date.now()) {
  return at <= now && now - at <= hours * 3600000;
}
export function comparable(row: Listing, barcode: string | null, now = Date.now()) {
  const q = row.history[0];
  return !!(
    barcode &&
    barcode === row.barcode &&
    !row.failed &&
    q?.stock &&
    q.price > 0 &&
    fresh(q.at, 72, now)
  );
}
export function median(prices: number[]) {
  const sorted = [...prices].sort((a, b) => a - b);
  if (!sorted.length) return null;
  return (sorted[Math.floor(sorted.length / 2)] + sorted[Math.floor((sorted.length - 1) / 2)]) / 2;
}
export function sameCode(a: string, b: string) {
  return /^\d{12,14}$/.test(a) && /^\d{12,14}$/.test(b)
    ? a.padStart(14, "0") === b.padStart(14, "0")
    : a === b;
}
export function parseQuote(html: string, barcode: string, host = "") {
  if (!/^\d{8,14}$/.test(barcode)) return;
  if (host === "www.akvaryem.com.tr") {
    const prop = (key: string) =>
      Array.from(
        html.matchAll(new RegExp("itemprop=['\"]" + key + "['\"]\\s+(?:content|href)=['\"]([^'\"]+)", "gi")),
        (m) => m[1],
      );
    const codes = prop("gtin(?:8|12|13|14)?"),
      prices = prop("price"),
      availability = prop("availability");
    const price = Number(prices[0]),
      stock = availability[0]?.split("/").pop();
    if (
      codes.length === 1 &&
      sameCode(codes[0], barcode) &&
      prices.length === 1 &&
      price > 0 &&
      price < 1e7 &&
      prop("priceCurrency").join("") === "TRY" &&
      availability.length === 1 &&
      (stock === "InStock" || stock === "OutOfStock")
    )
      return { price, stock: stock === "InStock" };
  }
  for (const match of html.matchAll(
    /<script\b[^>]*\btype=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi,
  )) {
    try {
      const root = JSON.parse(match[1]);
      for (const product of [root].flat().flatMap((x) => x?.["@graph"] ?? [x])) {
        if (product?.["@type"] !== "Product") continue;
        const gtins = ["gtin", "gtin8", "gtin12", "gtin13", "gtin14"].flatMap((k) =>
          product[k] ? [String(product[k])] : [],
        );
        if (
          !gtins.length &&
          host === "setaspetmarket.com" &&
          product.mpn === barcode &&
          html.includes('"barcodeList":["' + barcode + '"]')
        )
          gtins.push(barcode);
        if (!gtins.length || !gtins.every((code) => sameCode(code, barcode))) continue;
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

export const markets: Record<string, string> = {
  "teleskoppet.com": "Teleskop Pet",
  "hepsiburada.com": "Hepsiburada",
  "trendyol.com": "Trendyol",
  "n11.com": "n11",
  "ozelyem.com": "Özel Yem",
  "setaspetmarket.com": "Setaş Pet Market",
  "akvaryem.com.tr": "Akvaryem",
};
export function domain(url: string) {
  return new URL(url).hostname.replace(/^www\./, "");
}
export function shop(url: string) {
  const host = domain(url);
  return Object.hasOwn(markets, host) ? markets[host] : host;
}
export function searches(name: string) {
  const q = encodeURIComponent(name);
  return [
    ["Hepsiburada", "https://www.hepsiburada.com/ara?q=" + q],
    ["Trendyol", "https://www.trendyol.com/sr?q=" + q],
    ["n11", "https://www.n11.com/arama?q=" + q],
    ["Akakçe", "https://www.akakce.com/arama/?q=" + q],
  ];
}
export function ranked(rows: Listing[], barcode: string | null) {
  return rows
    .filter((x) => !!barcode && x.barcode === barcode)
    .map((x) => ({
      url: x.url,
      price: x.history[0]?.price,
      at: x.history[0]?.at,
      stock: x.history[0]?.stock,
      ok: comparable(x, barcode),
      failed: x.failed,
      manual: x.history[0]?.manual,
      changes: x.history.slice(0,10).map(q=>[q.changedAt??q.at,q.price,q.stock] as const),
    }))
    .sort((a, b) => Number(b.ok) - Number(a.ok) || (a.price ?? Infinity) - (b.price ?? Infinity));
}
