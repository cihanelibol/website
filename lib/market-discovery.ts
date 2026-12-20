import "server-only";
import { getAllProducts } from "./easytrade";
import { listings, record } from "./market-store";
import { parseQuote } from "./market";
import { readJson, updateJson } from "./storage";

const feeds = ["https://www.ozelyem.com/xml/sitemap/product.xml", "https://setaspetmarket.com/products.xml"];
const file = "market-discovery.json";
type Cursor = { urls: string[]; started: number; position: number };
const empty: Cursor = { urls: [], started: 0, position: 0 };

async function download(url: string) {
  const r = await fetch(url, {
    signal: AbortSignal.timeout(6000),
    redirect: "error",
    cache: "no-store",
    headers: { "User-Agent": "GriAkvaryumPriceMonitor/1.0 (+https://griakvaryum.com/iletisim)" },
  });
  if (!r.ok || !r.body) throw Error("Feed unavailable");
  const reader = r.body.getReader(),
    decoder = new TextDecoder();
  let html = "";
  try {
    while (html.length < 2500000) {
      const { done, value } = await reader.read();
      if (done) return html + decoder.decode();
      html += decoder.decode(value, { stream: true });
    }
    throw Error("Response too large");
  } finally {
    await reader.cancel();
  }
}

function candidate(u: string, feed: string) {
  const origin = new URL(feed).origin;
  return (
    u.startsWith(origin + "/") &&
    /^[a-z\d_-]{2,250}$/i.test(u.slice(origin.length + 1)) &&
    /seachem|sera-|eheim|jbl-|tetra-|fluval|sunsun|aqua-|aquawing|sobo|hailea|boyu|akvaryum|balik-|reeflowers|ocean-nutrition/i.test(
      u,
    )
  );
}
export function shopPaths(xml: string, feed: string) {
  return [...xml.matchAll(/<loc>(https:\/\/[^<]+)<\/loc>/g)]
    .map((m) => m[1])
    .filter((u) => candidate(u, feed));
}

// Scan a few new product pages per tick. Enrol only unambiguous, verified barcode matches.
export async function discoverOffers() {
  const cursor = await readJson(file, empty);
  const { started, position } = cursor;
  if (position >= cursor.urls.length) {
    if (Date.now() - started < 7 * 86400000) return { complete: true };
    const feedsData = await Promise.all(
      feeds.map(async (feed) => shopPaths(await download(feed), feed).slice(0, 3500)),
    );
    const known = new Set((await listings()).map((x) => x.url));
    const urls = [...new Set(feedsData.flat())].filter((x) => !known.has(x));
    if (feedsData.some((x) => !x.length)) throw Error("Empty feed");
    await updateJson<Cursor, void>(file, empty, (current) => ({
      value: current.started === started ? { urls, position: 0, started: Date.now() } : current,
      result: undefined,
    }));
    return { queued: urls.length };
  }
  const catalog = await getAllProducts();
  const products = new Map<string, (typeof catalog)[number] | null>();
  for (const p of catalog) {
    if (!p.barcode || !/^(?:\d{8}|\d{12,14})$/.test(p.barcode) || /^(\d)\1+$/.test(p.barcode)) continue;
    const key = p.barcode.padStart(14, "0");
    products.set(key, products.has(key) ? null : p);
  }
  if (!products.size) throw Error("Empty catalog");
  let next = position,
    added = 0;
  for (const url of cursor.urls.slice(position, position + 5)) {
    if (!feeds.some((f) => candidate(url, f))) throw Error("Invalid path");
    if (next !== position) await new Promise((r) => setTimeout(r, 1100));
    next++;
    let html;
    try {
      html = await download(url);
    } catch {
      break;
    }
    const code =
      html.match(/"gtin\d*"\s*:\s*"(\d{8,14})"/)?.[1] ?? html.match(/"barcodeList":\["(\d{8,14})"/)?.[1];
    const p = code && products.get(code.padStart(14, "0"));
    if (!p || !p.barcode) continue;
    const quote = parseQuote(html, p.barcode, new URL(url).hostname);
    if (!quote) continue;
    await record(
      { id: p.id, barcode: p.barcode, url, history: [] },
      { ...quote, at: Date.now(), own: p.price_with_tax },
    );
    added++;
  }
  await updateJson<Cursor, void>(file, empty, (current) => ({
    value:
      current.started === started && current.position === position ? { ...current, position: next } : current,
    result: undefined,
  }));
  return { added, remaining: cursor.urls.length - next };
}
