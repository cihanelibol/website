import { shopPaths } from "@/lib/market-discovery";
import { expect, it, vi } from "vitest";
import { parseQuote, ranked, automatic } from "@/lib/market";
import {
  reviewUnpaidCard,
  postOrderReminder,
  getOrdersByUser,
  claimPaymentAttempt,
  settleIyzicoPayment,
} from "@/lib/orders";
import { canRemind, type OrderRecord } from "@/lib/order-types";
import { updateJson } from "@/lib/storage";
vi.mock("@/lib/auth", () => ({
  requireFreshAdmin: async () => ({ id: "admin" }),
  getSessionUser: async () => ({ uid: "buyer" }),
}));
const base = {
  id: "A",
  userId: "buyer",
  paymentMethod: "iyzico",
  paymentStatus: "kontrol",
  total: 50,
  status: "yeni",
  paymentToken: "test",
} as const;
async function store(extra: object = {}) {
  await updateJson<OrderRecord[], void>("orders.json", [], () => ({
    value: [{ ...base, ...extra } as unknown as OrderRecord],
    result: undefined,
  }));
}
it("requires completed review before posting a single private notification, and hides the review note", async () => {
  await store();
  await expect(postOrderReminder("A")).rejects.toThrow();
  await reviewUnpaidCard("A", "ref", "private evidence");
  await postOrderReminder("A");
  const [o] = await getOrdersByUser("buyer");
  expect(o.reminderAt).toBeTruthy();
  expect(JSON.stringify(o)).not.toContain("private evidence");
  await expect(postOrderReminder("A")).rejects.toThrow();
  await claimPaymentAttempt("A");
  expect((await getOrdersByUser("buyer"))[0].reminderAt).toBeUndefined();
});
it("blocks manual nonpayment during checkout, after capture, on cancellation and on sandbox orders", async () => {
  for (const fields of [
    { paymentAttempt: { state: "ready", expiresAt: Date.now() + 60000 } },
    { paymentStatus: "odendi" },
    { status: "iptal" },
    { paymentSandbox: true },
    { submission: "pending" },
  ]) {
    await store(fields);
    await expect(reviewUnpaidCard("A", "ref", "private evidence")).rejects.toThrow();
  }
});
it("respects late payment and never sends a reminder to a paid customer", async () => {
  await store({ paymentStatus: "basarisiz" });
  await postOrderReminder("A");
  await settleIyzicoPayment("test", {
    status: "success",
    paymentStatus: "SUCCESS",
    fraudStatus: 1,
    paymentId: "P",
    basketId: "A",
    currency: "TRY",
    paidPrice: 50,
  });
  expect(canRemind((await getOrdersByUser("buyer"))[0])).toBe(false);
});
it("recognizes a zero-padded UPC in a marketplace graph and rejects a wrong variant", () => {
  const html =
    '<script type="application/ld+json">' +
    JSON.stringify({
      "@graph": [
        {
          "@type": "Product",
          gtin: "0000116043601",
          offers: {
            "@type": "Offer",
            price: 900,
            priceCurrency: "TRY",
            availability: "https://schema.org/InStock",
          },
        },
      ],
    }) +
    "</script>";
  expect(parseQuote(html, "000116043601")?.price).toBe(900);
  expect(parseQuote(html, "000116043602")).toBeUndefined();
  expect(automatic("https://www.trendyol.com/foo/test-p-123")).toBe(true);
  expect(automatic("https://www.hepsiburada.com/ara?q=fish")).toBe(false);
});
it("orders eligible shops by price before unavailable and unverified offers", () => {
  const rows = [90, 20, 80, 100].map((price, i) => ({
    id: 1,
    url: "https://shop" + i + ".com/",
    barcode: "12345678",
    failed: i === 1,
    history: [{ at: Date.now(), price, stock: i !== 2 }],
  }));
  expect(ranked(rows, "12345678").map((o) => o.price)).toEqual([90, 100, 20, 80]);
});

it("scopes discovery to the intended storefront and simple product paths", () => {
  const feed = "https://www.ozelyem.com/xml/sitemap/product.xml";
  const page = "https://www.ozelyem.com/sera-granul";
  expect(
    shopPaths(
      [page, page + "?next=other", page.replace(".com/", ".com.example/"), "https://other.com/sera-yem"]
        .map((u) => "<loc>" + u + "</loc>")
        .join(""),
      feed,
    ),
  ).toEqual([page]);
});
