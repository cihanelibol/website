import { listings } from "@/lib/market-store";
import { comparable } from "@/lib/market";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth";
import { getAllOrders } from "@/lib/orders";
import { accepted, daysBack, dayKey, isTest, sales, productRows } from "@/lib/retail";
import { paymentConfigured, paymentConfigError, paymentIsSandbox } from "@/lib/payments";
import { emailConfigured } from "@/lib/email";
import { formatPrice } from "@/lib/product-display";
import { getAllProducts } from "@/lib/easytrade";
import { orderGroup, GROUP_LABELS } from "./order-groups";
import Live from "./Live";
import { counters, Ranking, type Query } from "./reports";
async function Opportunities({ week }: { week: ReturnType<typeof sales> }) {
  const [{ traffic, offline }, products, offers] = await Promise.all([
    counters([...week.daily.keys()]),
    getAllProducts().catch(() => null),
    listings().catch(() => []),
  ]);
  const rows = productRows(week, traffic, products ?? []);
  const catalogue = new Map(products?.map((p) => [p.id, p]));
  const cuts = offers.filter(
    (r) =>
      comparable(r, catalogue.get(r.id)?.barcode ?? null) &&
      r.history[1]?.stock &&
      r.history[0].price < r.history[1].price,
  );
  const urgent = rows.filter((r) => r.advice).slice(0, 4);
  return (
    <div className="split">
      <section>
        <h3 className="section-title">Bu hafta neye bakalım?</h3>
        {!products && <p className="note">Stok bilgisine ulaşılamadı.</p>}
        {cuts.slice(0, 2).map((r) => (
          <Link className="line" key={r.id + r.url} href={"/admin/rakipler?id=" + r.id}>
            <span>
              <strong>{catalogue.get(r.id)?.name}</strong>
              <span className="note block">
                {new URL(r.url).hostname} · {formatPrice(r.history[1].price)} → {formatPrice(r.history[0].price)}
              </span>
            </span>
            <span className="jump">Fiyat düştü</span>
          </Link>
        ))}
        {urgent.map((p) => (
          <Link key={p.id} href={"/admin/urunler?gun=7&id=" + p.id} className="line">
            <span>
              <strong>{p.name}</strong>
              <span className="note block">
                {p.views} görüntüleme · {p.qty} adet satış · {p.stock ?? "—"} stok
              </span>
            </span>
            <span className="jump">{p.advice}</span>
          </Link>
        ))}
        {!cuts.length && !urgent.length && (
          <p className="note">Son 7 günlük verilerde uyarı eşiğini aşan ürün yok.</p>
        )}
        <Link className="jump mt-4 inline-block" href="/admin/urunler?gun=7">
          Ürün performansını incele →
        </Link>
      </section>
      {offline ? (
        <p>Ölçümler alınamadı.</p>
      ) : (
        <Ranking
          title="En çok tıklananlar · 7 gün"
          items={rows.slice(0, 5).map((p) => [p.name, p.clicks, "/admin/urunler?gun=7&id=" + p.id])}
        />
      )}
    </div>
  );
}
export default async function Overview({ searchParams }: Query) {
  await requireAdmin();
  const f = (await searchParams).filtre;
  if (typeof f === "string") redirect("/admin/siparisler?filtre=" + encodeURIComponent(f));
  const orders = await getAllOrders();
  const today = dayKey(),
    valid = orders.filter(accepted),
    recent = valid.filter((o) => dayKey(o.createdAt) === today);
  const days = daysBack(14),
    week = sales(orders, days.slice(7)),
    previous = sales(orders, days.slice(0, 7));
  const queue = orders.filter((o) => !isTest(o)).map(orderGroup);
  const max = Math.max(1, ...week.daily.values());
  const warning =
    paymentConfigError() || !paymentConfigured()
      ? "Kartla ödeme kapalı."
      : paymentIsSandbox()
        ? "Kartla ödeme test modunda."
        : "";
  return (
    <>
      <div className="desk-bar">
        <h2 className="headline" aria-live="polite">
          {recent.length ? "Bugün " + recent.length + " sipariş geldi" : "Bugün henüz sipariş yok"}
        </h2>
        <Link className="action" href={"/admin/siparisler" + (recent.length ? "?filtre=bugun" : "")}>
          Siparişleri aç →
        </Link>
      </div>
      <Live ids={valid.map((o) => o.id)} />
      {(warning || !emailConfigured()) && (
        <p className="warn text-sm mt-3">
          {warning} {!emailConfigured() && "E-posta bildirimleri kapalı."}
        </p>
      )}
      <div className="band">
        <div>
          <span className="note">Bugünkü ödenen tutar</span>
          <strong>{formatPrice(sales(orders, [today]).total)}</strong>
        </div>
        {(["hazirlanacak", "tahsilat", "kontrol"] as const).map((g) => (
          <Link href={"/admin/siparisler?filtre=" + g} key={g}>
            <span className="note">{g === "tahsilat" ? "Tahsilat bekleyen" : GROUP_LABELS[g]}</span>
            <strong>{queue.filter((v) => v === g).length} ›</strong>
          </Link>
        ))}
      </div>
      <div className="split">
        <section>
          <div className="desk-bar">
            <h3 className="section-title">Son siparişler</h3>
            <Link className="jump" href="/admin/siparisler?filtre=tumu">
              Tümü →
            </Link>
          </div>
          {valid.slice(0, 4).map((o) => (
            <Link
              className="line"
              href={"/admin/siparisler?filtre=tumu&siparis=" + encodeURIComponent(o.id)}
              key={o.id}
            >
              <span className="flex-1">
                {o.customerName}
                <small className="note block">{GROUP_LABELS[orderGroup(o)]}</small>
              </span>
              <span className="note">
                {new Date(o.createdAt).toLocaleString("tr-TR", {
                  timeZone: "Europe/Istanbul",
                  day: "numeric",
                  month: "short",
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </span>
              <strong>{formatPrice(o.total)}</strong>
            </Link>
          ))}
          {!valid.length && <p className="note">İlk siparişiniz burada görünecek.</p>}
        </section>
        <section>
          <h3 className="section-title">Son 7 gün · {formatPrice(week.total)}</h3>
          <p className="note">
            {week.count} ödenen sipariş · Önceki 7 gün {formatPrice(previous.total)}
          </p>
          <div className="flex gap-2 mt-4">
            {[...week.daily].map(([d, v]) => (
              <div key={d} className="flex-1 text-center text-xs" title={d + " · " + formatPrice(v)}>
                <div className="h-28 flex items-end border-b border-slate-400/30 mb-2">
                  <div className="w-full rounded-t-sm bg-teal-600" style={{ height: (100 * v) / max + "%" }} />
                </div>
                {d.slice(8)}.{d.slice(5, 7)}
              </div>
            ))}
          </div>
          <p className="note mt-3">Sipariş tarihine göre, kargo dahil. İptaller ve testler hariç.</p>
        </section>
      </div>
      <Suspense fallback={<p className="note mt-6">Ürünler inceleniyor…</p>}>
        <Opportunities week={week} />
      </Suspense>
    </>
  );
}
