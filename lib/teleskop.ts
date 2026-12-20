import type { Listing } from "./market";
// Public T-Soft category pages carry prices including VAT in total_sale_price.
// Decode the JSON strings only. Never execute storefront scripts.
export const origin = "https://teleskoppet.com";
export const departments = ["tatli-su", "tuzlu-su", "bitki", "surungen", "kus", "kemirgen", "kedi", "kopek"];
export type PetOffer = { name: string; barcode: string; url: string; price: number; stock: boolean };
export type PetEntry = PetOffer & { at: number; changes: [number, number, boolean][] };
export type PetIndex = {
  items: Record<string, PetEntry>;
  started: number;
  completed?: number;
  queue: string[];
  errors: number;
  total: number;
};
export const emptyIndex = (): PetIndex => ({ items: {}, queue: [], errors: 0, total: 0, started: 0 });
export function productPath(value: string) {
  if (typeof value !== "string" || value.length > 400) return;
  try {
    const u = new URL(value, origin);
    if (
      u.origin !== origin ||
      u.username ||
      u.password ||
      u.search ||
      u.hash ||
      !/^\/[\p{L}\d_-]+(?:\/[\p{L}\d_-]+)*$/u.test(decodeURIComponent(u.pathname))
    )
      return;
    return u.pathname;
  } catch {
    return;
  }
}
export function sitemapPaths(xml: string) {
  return [
    ...new Set(
      Array.from(xml.matchAll(/<loc>([^<]+)<\/loc>/g), (m) => productPath(m[1])).filter((s): s is string => !!s),
    ),
  ];
}
export function readPetPage(html: string, path: string) {
  const offers: PetOffer[] = [];
  for (const match of html.matchAll(/PRODUCT_DATA\.push\(JSON\.parse\('([^\r\n]*?)'\)\)/g)) {
    try {
      const data = JSON.parse(JSON.parse('"' + match[1].replaceAll("\\'", "'") + '"'));
      const url = productPath(data.url);
      const price = Number(data.total_sale_price);
      if (
        !url ||
        typeof data.name !== "string" ||
        !data.name.trim() ||
        typeof data.available !== "boolean" ||
        !["TL", "TRY"].includes(data.currency_code) ||
        (!(price > 0 && price < 1e7) && !(data.total_sale_price === 0 && !data.available))
      )
        continue;
      offers.push({
        url: origin + url,
        name: data.name.trim().slice(0, 250),
        barcode: String(data.barcode ?? "")
          .trim()
          .slice(0, 40),
        price: Math.round(price * 100) / 100,
        stock: data.available,
      });
    } catch {
      continue;
    }
  }
  const pages = [...html.matchAll(/href=["'](\/[a-z-]+)\?pg=(\d+)["']/gi)]
    .filter((m) => m[1] === path)
    .map((m) => Number(m[2]));
  return { offers, pages: Math.min(150, Math.max(1, ...pages)) };
}
export async function fetchPet(path: string) {
  if (
    (!path.startsWith("/") || productPath(path.split("?")[0]) !== path.split("?")[0]) &&
    path !== "/xml/sitemap/product.xml"
  )
    throw Error("Unexpected product path");
  const response = await fetch(origin + path, {
    redirect: "error",
    signal: AbortSignal.timeout(8500),
    cache: "no-store",
    headers: { "User-Agent": "GriAkvaryumPriceMonitor/1.0 (+https://griakvaryum.com/iletisim)" },
  });
  if (!response.ok || !response.body) throw Error("Teleskop Pet unavailable");
  const reader = response.body.getReader(),
    decoder = new TextDecoder();
  let html = "";
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      html += decoder.decode(value, { stream: true });
      if (html.length > 5_000_000) throw Error("Oversized page");
    }
    return html + decoder.decode();
  } finally {
    await reader.cancel();
  }
}
export function saveOffers(index: PetIndex, offers: PetOffer[], now: number) {
  for (const o of offers) {
    const previous = index.items[o.url];
    const changes = previous?.barcode === o.barcode ? previous.changes : [];
    if (!changes.length || changes[0][1] !== o.price || changes[0][2] !== o.stock)
      changes.unshift([now, o.price, o.stock]);
    index.items[o.url] = { ...o, at: now, changes: changes.slice(0, 10) };
  }
}
export function validBarcode(s: string | null) {
  return !!s && /^(?:\d{8}|\d{12,14})$/.test(s) && !/^([0-9])\1+$/.test(s);
}

export function ambiguousCodes(products: { barcode: string | null }[]) {
  const seen = new Set<string>(),
    duplicates = new Set<string>();
  for (const { barcode } of products) {
    if (!barcode || !validBarcode(barcode)) continue;
    if (seen.has(barcode)) duplicates.add(barcode);
    seen.add(barcode);
  }
  return duplicates;
}
type Product = { id: number; barcode: string | null };
// Keep only unambiguous barcode matches. A newer manual or individual check wins for the same URL.
export function matchOffers(products: Product[], index: PetIndex, manual: Listing[]) {
  const blocked = ambiguousCodes(Object.values(index.items));
  const byCode = new Map<string, Product | null>();
  for (const p of products)
    if (p.barcode && validBarcode(p.barcode)) byCode.set(p.barcode, byCode.has(p.barcode) ? null : p);
  const rows = new Map(manual.map((x) => [x.id + "|" + x.url, x]));
  for (const x of Object.values(index.items)) {
    const p = byCode.get(x.barcode);
    if (!p || blocked.has(x.barcode)) continue;
    const key = p.id + "|" + x.url;
    const prev = rows.get(key);
    if (prev?.checked && prev.checked >= x.at) continue;
    const history = x.changes.map(([at, price, stock], i) => ({
      at: i === 0 ? x.at : at,
      changedAt: at,
      price,
      stock,
    }));
    rows.set(key, { id: p.id, url: x.url, barcode: x.barcode, checked: x.at, history });
  }
  return [...rows.values()];
}
