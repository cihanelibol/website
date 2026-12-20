import "server-only";
import { readJson, updateJson } from "./storage";
import { automatic, parseQuote, seeds, type Listing, type Quote } from "./market";
import { getAllProducts } from "./easytrade";
import { dayKey } from "./retail";
const file = "market.json";
export function listings() {
  return readJson<Listing[]>(file, seeds);
}
export async function record(listing: Listing, quote?: Quote, failed = false, at = Date.now()) {
  return updateJson<Listing[], void>(file, seeds, (value) => {
    let row = value.find((x) => x.id === listing.id && x.url === listing.url);
    if (!row) {
      if (value.length >= 10000) throw new Error("Listing unavailable");
      row = { ...listing, history: [] };
      value.push(row);
    }
    if ((row.checked ?? 0) <= at) {
      if (row.barcode !== listing.barcode) row.history = [];
      row.barcode = listing.barcode;
      row.checked = at;
      row.failed = failed;
      if (quote) row.history = [quote, ...row.history].slice(0, 60);
    }
    return { value, result: undefined };
  });
}
export async function checkListing(
  row: Listing,
  product: { barcode: string | null; price_with_tax: number },
) {
  if (!automatic(row.url) || !product.barcode || product.barcode !== row.barcode) return false;
  const at = Date.now();
  let result;
  try {
    const response = await fetch(row.url, {
      redirect: "error",
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
      headers: {
        Accept: "text/html",
        "User-Agent": "GriAkvaryumPriceMonitor/1.0 (+https://griakvaryum.com/iletisim)",
      },
    });
    if (response.ok && response.body && response.headers.get("content-type")?.includes("text/html")) {
      const reader = response.body.getReader(),
        decoder = new TextDecoder();
      let html = "";
      while (html.length < 2000000) {
        const part = await reader.read();
        if (part.done) break;
        html += decoder.decode(part.value, { stream: true });
      }
      await reader.cancel();
      result = parseQuote(html, row.barcode, new URL(row.url).hostname);
    }
  } catch {}
  if (!result && row.history[0]?.manual) {
    await record(row, undefined, false, at);
    return false;
  }
  await record(row, result ? { ...result, at, own: product.price_with_tax } : undefined, !result, at);
  return !!result;
}
export type Snapshot = Record<number, [number, number]>;
export async function refreshMarket() {
  const products = await getAllProducts(true);
  const catalog = new Map(products.map((p) => [p.id, p]));
  const date = dayKey();
  const snapshot: Snapshot = Object.fromEntries(
    products.map((p) => [p.id, [p.price_with_tax, p.stock_quantity]]),
  );
  if (products.length)
    await updateJson<Record<string, Snapshot>, void>("stock-history.json", {}, (value) => {
      value[date] = snapshot;
      for (const k of Object.keys(value).sort().reverse().slice(31)) delete value[k];
      return { value, result: undefined };
    });
  return refreshOffers(catalog);
}
export async function refreshOffers(
  catalog?: Map<number, { barcode: string | null; price_with_tax: number }>,
) {
  const due = (await listings())
    .filter((r) => automatic(r.url) && (!r.checked || Date.now() - r.checked > 23 * 3600000))
    .sort((a, b) => (a.checked ?? 0) - (b.checked ?? 0));
  if (!due.length) return { verified: 0, checked: 0, products: catalog?.size ?? 0 };
  const products = catalog ?? new Map((await getAllProducts()).map((p) => [p.id, p]));
  const rows = due.filter((r) => products.get(r.id)?.barcode === r.barcode).slice(0, 8);
  let verified = 0;
  for (const row of rows) if (await checkListing(row, products.get(row.id)!)) verified++;
  return { verified, checked: rows.length, products: products.size };
}
