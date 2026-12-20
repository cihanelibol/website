import { expect, test } from "vitest";
import { homeShelves, rankSales } from "@/lib/home-shelves";
import type { EtProduct } from "@/lib/easytrade";
import type { OrderRecord } from "@/lib/order-types";

function product(id: number, name: string, category = "", stock = 4) {
  return { id, name, stock_quantity: stock, categories: category ? [{ id, name: category }] : [], images: [] } as unknown as EtProduct;
}

test("paid unit totals exclude cancelled, sandbox, test and unpaid orders", () => {
  const order = { paymentStatus: "odendi", items: [{ id: 2, qty: 3 }] } as OrderRecord;
  const other = { ...order, items: [{ id: 1, qty: 5, name: "Yem", price: 10 }] };
  expect(rankSales([order, other, order, { ...other, paymentSandbox: true },
    { ...other, status: "iptal" }, { ...other, paymentStatus: "beklemede" },
    { ...other, kind: "payment-test" }])).toEqual([2, 1]);
});

test("shelves use available items, omit empty categories and do not claim unverified sales", () => {
  const products = [product(1, "Pul", "Pul Yemler"), product(2, "Test", "pH Testleri"),
    product(3, "Top", "Kedi Oyuncakları", 0), product(4, "Pompa")];
  expect(homeShelves(products, [3]).map(s => s.title)).toEqual(["Öne çıkanlar", "Yemler", "Bakım ürünleri"]);
  const shelves = homeShelves([...products, product(5, "Kuş oyuncağı")], [3, 4]);
  expect(shelves[0].title).toBe("Çok satanlar");
  expect(shelves[0].products.map(p => p.id)).toEqual([4]);
  expect(shelves.at(-1)?.title).toBe("Oyuncaklar");
  expect(homeShelves([], [])).toEqual([]);
});
