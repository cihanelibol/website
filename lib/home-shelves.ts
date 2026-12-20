import "server-only";
import type { EtProduct } from "./easytrade";
import { norm, productGroupKeys } from "./catalog";
import type { OrderRecord } from "./order-types";
import { paid } from "./retail";
import { readJson } from "./storage";

export function rankSales(orders: OrderRecord[]) {
  const totals = new Map<number, number>();
  for (const order of orders) {
    if (!paid(order)) continue;
    for (const { id, qty } of order.items) totals.set(id, (totals.get(id) ?? 0) + qty);
  }
  return [...totals.keys()].sort((a, b) => totals.get(b)! - totals.get(a)!);
}

// Only the ranked product IDs are cached or returned to the storefront.
let ranking: { expires: number; ids: Promise<number[]> } | undefined;
export function bestSellerIds() {
  const now = Date.now();
  if (!ranking || ranking.expires < now) {
    ranking = {
      expires: now + 5 * 60_000,
      ids: readJson<OrderRecord[]>("orders.json", []).then(rankSales).catch(() => []),
    };
  }
  // A slow reporting query must not block shopping.
  return Promise.race([ranking.ids, new Promise<number[]>(resolve => {
    setTimeout(() => resolve([]), 800).unref();
  })]);
}

const departments = [
  ["yemler", "Yemler"],
  ["su-bakimi", "Bakım ürünleri"],
  ["oyuncaklar", "Oyuncaklar"],
  ["filtreler", "Filtreler"],
  ["dekor-taban", "Dekor ve taban"],
  ["bitki-co2", "Bitki ve CO₂"],
] as const;

const limit = 8;
export function homeShelves(products: EtProduct[], ranking: number[]) {
  const available = products.filter(p => p.stock_quantity > 0);
  const byId = new Map(available.map(p => [p.id, p]));
  const sold = ranking.flatMap(id => byId.get(id) ?? []).slice(0, limit);
  const score = (p: EtProduct) => Number(p.images.length > 0) * 2 + Number(!!p.description?.trim());
  available.sort((a, b) => score(b) - score(a));
  const groups = new Map(available.map(p => [p.id, productGroupKeys(p)]));
  const displayed = new Set(sold);
  const highlights: EtProduct[] = [];
  const sections = departments.map(([key, title]) => {
    const toys = key === "oyuncaklar";
    const matches = available.filter(p => toys
      ? /oyuncak|oyuncag/.test(norm(p.name)) || p.categories.some(c => norm(c.name).includes("oyuncak"))
      : groups.get(p.id)!.includes(key));
    // Show different product families before additional sizes of the same range.
    const families = new Set<string>();
    const first: EtProduct[] = [], rest: EtProduct[] = [];
    for (const product of matches) {
      const family = norm(product.name).replace(/\d+/g, "").trim().split(/\s+/).slice(0, 2).join(" ");
      (families.has(family) ? rest : first).push(product);
      families.add(family);
    }
    const ordered = [...first, ...rest];
    const products = ordered.filter(p => !displayed.has(p)).slice(0, limit);
    if (!products.length) products.push(...ordered.slice(0, limit));
    products.forEach(p => displayed.add(p));
    const highlight = ordered.find(p => !displayed.has(p) && p.images.length);
    if (highlight) highlights.push(highlight);
    const toyCategory = matches[0]?.categories.find(c => norm(c.name).includes("oyuncak"));
    const href = toys ? (toyCategory ? "/urunler?kategori=" + toyCategory.id : "/urunler?q=oyunca") : "/kategori/" + key;
    return { key, title, href, products };
  }).filter(section => section.products.length);

  const picks = sold.length ? sold :
    [...new Set([...highlights, ...available].filter(p => !displayed.has(p)))].slice(0, limit);
  if (!picks.length) return sections;
  return [
    { key: "vitrin", title: sold.length ? "Çok satanlar" : "Öne çıkanlar", href: "/urunler", products: picks },
    ...sections,
  ];
}
