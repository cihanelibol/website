import { expect, it, vi } from "vitest";
import { emptyIndex, matchOffers, readPetPage, saveOffers, sitemapPaths, origin } from "@/lib/teleskop";
import { petIndex, syncPetBatch } from "@/lib/teleskop-store";
import { comparable } from "@/lib/market";
const barcode = "4001942445214";
const item = {
  url: "/sera-mini",
  name: "Sera İmmün",
  available: false,
  total_sale_price: 756,
  total_price: 945,
  barcode,
  currency_code: "TL",
};
function page(data = item) {
  return "PRODUCT_DATA.push(JSON.parse('" + JSON.stringify(JSON.stringify(data)).slice(1, -1) + "'))";
}
it("reads T-Soft discounted prices, stock and category pagination without running page scripts", () => {
  const { offers, pages } = readPetPage(
    page() + '<a href="/tatli-su?pg=32"></a><a href="/kedi?pg=140"></a>',
    "/tatli-su",
  );
  expect(pages).toBe(32);
  expect(offers).toEqual([{ url: origin + "/sera-mini", barcode, stock: false, name: item.name, price: 756 }]);
  for (const change of [
    { url: "//other.test/p" },
    { currency_code: "USD" },
    { total_sale_price: 0, available: true },
  ])
    expect(readPetPage(page({ ...item, ...change }), "/sera").offers).toHaveLength(0);
  expect(sitemapPaths("<loc>https://other.test/a</loc><loc>" + origin + "/sera-mini</loc>")).toEqual([
    "/sera-mini",
  ]);
});
it("keeps out-of-stock entries visible, rejects ambiguous codes and records changes once", () => {
  const db = emptyIndex();
  const product = { id: 1, barcode };
  const offer = readPetPage(page(), "/sera").offers[0];
  const now = Date.now();
  saveOffers(db, [offer], now - 500);
  expect(matchOffers([product, { id: 2, barcode }], db, [])).toHaveLength(0);
  expect(comparable(matchOffers([product], db, [])[0], barcode)).toBe(false);
  const copy = structuredClone(db);
  saveOffers(copy, [{ ...offer, url: origin + "/different", name: "Başka ürün" }], now);
  expect(matchOffers([product], copy, [])).toHaveLength(0);
  saveOffers(db, [{ ...offer, price: 740, stock: true }], now - 100);
  saveOffers(db, [{ ...offer, price: 740, stock: true }], now);
  const rows = matchOffers([product], db, []);
  expect(rows[0].history).toHaveLength(2);
  expect(comparable(rows[0], barcode)).toBe(true);
  expect(matchOffers([product], db, [{ ...rows[0], failed: true, checked: now + 1 }])[0].failed).toBe(true);
});
it("scans categories once daily, skips seen products and fills gaps from the sitemap", async () => {
  const xml = "<loc>" + origin + "/sera-mini</loc><loc>" + origin + "/missing</loc>";
  vi.useFakeTimers({ toFake: ["setTimeout"] });
  try {
    const fetch = vi.fn(
      async (url: string) =>
        new Response(
          url.endsWith(".xml")
            ? xml
            : url.endsWith("missing")
              ? page({ ...item, url: "/missing", barcode: "" })
              : page(),
        ),
    );
    vi.stubGlobal("fetch", fetch);
    const sync = syncPetBatch();
    for (let i = 0; i < 30; i++) {
      await new Promise((resolve) => setImmediate(resolve));
      await vi.runOnlyPendingTimersAsync();
    }
    vi.useRealTimers();
    await expect(sync).resolves.toMatchObject({ complete: true, products: 2 });
    expect((await petIndex()).items[origin + "/missing"].barcode).toBe("");
    expect(fetch).not.toHaveBeenCalledWith(origin + "/sera-mini", expect.anything());
    await syncPetBatch();
    expect(fetch).toHaveBeenCalledTimes(10);
  } finally {
    vi.useRealTimers();
  }
});
