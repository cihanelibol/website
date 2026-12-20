import { cartStep, paidStep } from "@/lib/store-metrics";
import { ANALYTICS_PREFERENCE } from "@/lib/analytics";
import { expect, it, vi } from "vitest";
import { accepted, dayKey, daysBack, sales, productRows, mergeDays } from "@/lib/retail";
import type { OrderRecord } from "@/lib/order-types";
import { POST } from "@/app/api/olcum/route";
import { POST as monitor } from "@/app/api/internal/market/route";
import { retailDays } from "@/lib/storage";
import { median, parseQuote, seeds, comparable, automatic, secureUrl } from "@/lib/market";
import { listings, checkListing, record } from "@/lib/market-store";
const order: OrderRecord = {
  id: "1",
  customerName: "Demo",
  addressText: "Mahalle, İlçe, İzmir 35000",
  userId: "u",
  phone: "",
  email: "",
  items: [{ id: 123, name: "Yem", qty: 3, price: 100 }],
  paymentMethod: "iyzico",
  paymentStatus: "odendi",
  createdAt: "2026-12-19T21:00:00Z",
  total: 340,
  shippingFee: 40,
};
it("counts real orders once on Istanbul dates, separates shipping and excludes abandoned payments", () => {
  const days = daysBack(7, Date.parse(order.createdAt));
  expect(days.at(-1)).toBe("2026-12-20");
  const excluded: OrderRecord[] = [
    { ...order, kind: "payment-test" },
    { ...order, paymentSandbox: true },
    { ...order, paymentStatus: "basarisiz" },
    { ...order, status: "iptal" },
    { ...order, paymentStatus: "beklemede" },
  ];
  expect(excluded.some(accepted)).toBe(false);
  const unpaid: OrderRecord = { ...order, paymentMethod: "iyzico-bekliyor", paymentStatus: "beklemede" };
  expect(accepted(unpaid)).toBe(true);
  const stats = sales([...excluded, order, unpaid], days);
  expect(stats.total).toBe(340);
  expect(stats.cities.get("İZMİR")?.count).toBe(1);
  const rows = productRows(stats, { "view:123": 50, "click:123": 7 }, [
    { id: 123, name: "Yem", stock_quantity: 2, price_with_tax: 90 },
  ]);
  expect(rows[0]).toMatchObject({
    qty: 3,
    revenue: 300,
    views: 50,
    clicks: 7,
    cover: 4,
    advice: "Tedarik planla",
  });
});
function request(keys: string[], consent = "granted", origin = "https://test.example") {
  return new Request("https://test.example/api/olcum", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-analytics-consent": consent,
      origin,
      "x-vercel-ip-city": "Ankara",
    },
    body: JSON.stringify(keys),
  });
}
it("accepts only consented counters and ignores arbitrary city headers outside Vercel", async () => {
  expect((await POST(request(["view:123"], "denied"))).status).toBe(403);
  expect((await POST(request(["view:123"], "granted", "https://other.test"))).status).toBe(403);
  expect((await POST(request(["search:secret"]))).status).toBe(400);
  expect((await POST(request(["visit:Google", "view:123", "view:123"]))).status).toBe(204);
  vi.stubEnv("VERCEL", "1");
  expect((await POST(request(["visit:Google", "click:123"]))).status).toBe(204);
  expect(mergeDays(await retailDays([dayKey()]))).toMatchObject({
    "view:123": 1,
    "city:Bilinmiyor": 1,
    "city:Ankara": 1,
    "visit:Google": 2,
    "click:123": 1,
  });
});
const row = seeds[0];
const html =
  '<script type="application/ld+json">' +
  JSON.stringify({
    "@type": "Product",
    gtin13: row.barcode,
    offers: {
      "@type": "Offer",
      price: "930.00",
      priceCurrency: "TRY",
      availability: "https://schema.org/InStock",
    },
  }) +
  "</script>";
it("validates product, currency, stock and price age", () => {
  expect(parseQuote(html, row.barcode)).toEqual({ stock: true, price: 930 });
  expect(parseQuote(html, "12345678")).toBeUndefined();
  expect(parseQuote(html.replace("TRY", "USD"), row.barcode)).toBeUndefined();
  expect(median([100, 300, 20, 120])).toBe(110);
  const quote = { stock: true, price: 930, at: Date.now(), own: 1000 };
  expect(comparable({ ...row, history: [quote] }, row.barcode)).toBe(true);
  expect(comparable({ ...row, history: [quote] }, row.barcode, quote.at + 73 * 3600000)).toBe(false);
  expect(comparable({ ...row, history: [{ ...quote, stock: false }] }, row.barcode)).toBe(false);
});
it("retains previous prices on a failed refresh without including them in the market", async () => {
  const fetch = vi
    .fn()
    .mockResolvedValueOnce(new Response(html, { headers: { "Content-Type": "text/html" } }))
    .mockRejectedValueOnce(new Error("offline"));
  vi.stubGlobal("fetch", fetch);
  const p = { barcode: row.barcode, price_with_tax: 1000 };
  expect(await checkListing(row, p)).toBe(true);
  expect(await checkListing(row, p)).toBe(false);
  const saved = (await listings())[0];
  expect(saved.history[0].price).toBe(930);
  expect(comparable(saved, row.barcode)).toBe(false);
  await record(row, { at: Date.now(), price: 920, own: 1000, stock: true, manual: true });
  expect((await listings())[0].history).toHaveLength(2);
});
it("limits outbound requests to approved domains and protects the scheduled job", async () => {
  expect(automatic("https://vizvizpetclub.com.example.com/x")).toBe(false);
  expect(secureUrl("javascript:alert(1)")).toBeUndefined();
  expect((await monitor(request([]))).status).toBe(401);
});

it("attributes checkout only once per consented detail session and sends no customer or order information", () => {
  const storage = new Map<string, string>();
  const getItem = (key: string) => storage.get(key) ?? null;
  vi.stubGlobal("localStorage", { getItem });
  vi.stubGlobal("sessionStorage", { getItem, setItem: (key: string, value: string) => storage.set(key, value) });
  const send = vi.fn().mockResolvedValue(new Response());
  vi.stubGlobal("fetch", send);
  storage.set("gri-visit", JSON.stringify({ last: Date.now(), channel: "Google", seen: ["detail:123"] }));
  storage.set("ga_checkout_draft", JSON.stringify({ resultUrl: "/sepet/sonuc?siparis=private" }));
  cartStep(123);
  expect(send).not.toHaveBeenCalled();
  storage.set(ANALYTICS_PREFERENCE, "granted");
  cartStep(123);
  paidStep("unrelated", [{ id: 123 }]);
  paidStep("private", [{ id: 123 }]);
  paidStep("private", [{ id: 123 }]);
  expect(send.mock.calls.map((call) => JSON.parse(call[1].body))).toEqual([
    ["cart:123", "added:123"],
    ["converted:123", "buyer:Google"],
  ]);
});
