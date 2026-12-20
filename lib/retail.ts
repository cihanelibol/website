import type { OrderRecord } from "./order-types";
import { orderGroup } from "../app/admin/order-groups";
const dayFormat = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Istanbul" });
export const dayKey = (time: number | string = Date.now()) => dayFormat.format(new Date(time));
export const daysBack = (days: number, now = Date.now()) =>
  Array.from({ length: days }, (_, i) => dayKey(now - (days - i - 1) * 86400000));
export const isTest = (o: OrderRecord) => !!o.paymentSandbox || o.kind === "payment-test";
export const accepted = (o: OrderRecord) =>
  !isTest(o) &&
  o.status !== "iptal" &&
  (o.paymentStatus === "odendi" || (orderGroup(o) === "tahsilat" && o.paymentStatus === "beklemede"));
export const paid = (o: OrderRecord) => accepted(o) && o.paymentStatus === "odendi";
export type Traffic = Record<string, number>;
export function mergeDays(days: Traffic[]) {
  const result: Traffic = {};
  for (const d of days) for (const [key, count] of Object.entries(d)) result[key] = (result[key] ?? 0) + count;
  return result;
}
export function sales(orders: OrderRecord[], days: string[]) {
  const daily = new Map(days.map((d) => [d, 0]));
  const products = new Map<number, { id: number; name: string; qty: number; revenue: number; orders: number }>();
  const cities = new Map<string, { count: number; total: number }>();
  const members = new Map<string, number>();
  let count = 0,
    total = 0;
  for (const o of orders) {
    if (!paid(o)) continue;
    const date = dayKey(o.createdAt);
    if (!daily.has(date)) continue;
    daily.set(date, daily.get(date)! + o.total);
    total += o.total;
    count++;
    if (o.userId) members.set(o.userId, (members.get(o.userId) ?? 0) + 1);
    const city =
      o.addressText
        .match(/,\s*([\p{L} ]{2,32})\s*\d{5}\s*$/u)?.[1]
        .trim()
        .toLocaleUpperCase("tr-TR") || "Bilinmiyor";
    const place = cities.get(city) ?? { count: 0, total: 0 };
    place.count++;
    place.total += o.total;
    cities.set(city, place);
    const ids = new Set<number>();
    for (const i of o.items) {
      const p = products.get(i.id) ?? { id: i.id, name: i.name, qty: 0, revenue: 0, orders: 0 };
      p.qty += i.qty;
      p.revenue += i.price * i.qty;
      if (!ids.has(i.id)) p.orders++;
      ids.add(i.id);
      products.set(i.id, p);
    }
  }
  return {
    count,
    total,
    products,
    cities,
    daily,
    members: members.size,
    repeat: [...members.values()].filter((n) => n > 1).length,
  };
}
export function productRows(
  report: ReturnType<typeof sales>,
  traffic: Traffic,
  catalog: { id: number; name: string; stock_quantity: number; price_with_tax: number }[],
) {
  const products = new Map(catalog.map((p) => [p.id, p]));
  const ids = new Set([
    ...products.keys(),
    ...report.products.keys(),
    ...Object.keys(traffic)
      .filter((k) => /^(show|click|view|cart):/.test(k))
      .map((k) => Number(k.split(":")[1])),
  ]);
  return [...ids]
    .map((id) => {
      const product = products.get(id),
        sale = report.products.get(id),
        qty = sale?.qty ?? 0;
      const stock = product?.stock_quantity ?? null;
      const cover = stock !== null && qty ? Math.floor((stock * report.daily.size) / qty) : null;
      const views = traffic["view:" + id] || 0,
        clicks = traffic["click:" + id] || 0,
        shows = traffic["show:" + id] || 0,
        cart = traffic["cart:" + id] || 0;
      const advice =
        stock === 0 && (views >= 10 || qty)
          ? "Stok yenile"
          : cover !== null && cover <= 7 && qty >= 3
            ? "Tedarik planla"
            : views >= 50 && !qty
              ? "Fiyatı ve içeriği incele"
              : cart >= 10 && !qty
                ? "Kargo koşullarını kontrol et"
                : "";
      return {
        id,
        name: product?.name ?? sale?.name ?? "Ürün #" + id,
        qty,
        stock,
        cover,
        views,
        detail: traffic["detail:" + id] || 0,
        added: traffic["added:" + id] || 0,
        converted: traffic["converted:" + id] || 0,
        clicks,
        shows,
        cart,
        revenue: sale?.revenue ?? 0,
        price: product?.price_with_tax ?? null,
        advice,
      };
    })
    .sort((a, b) => b.clicks - a.clicks || b.qty - a.qty || b.views - a.views);
}
