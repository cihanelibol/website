import { petIndex } from "@/lib/teleskop-store";
import { matchOffers, emptyIndex } from "@/lib/teleskop";
import { Stat, Ring } from "./Widgets";
import SalesChart from "./SalesChart";
import { listings } from "@/lib/market-store";
import { comparable, fresh } from "@/lib/market";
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
  const [{ traffic, offline }, products, manual, index] = await Promise.all([
    counters([...week.daily.keys()]),
    getAllProducts().catch(() => null),
    listings().catch(() => []),
    petIndex().catch(emptyIndex),
  ]);
  const rows = productRows(week, traffic, products ?? []);
  const catalogue = new Map(products?.map((p) => [p.id, p]));
  const cuts = matchOffers(products ?? [], index, manual).filter(
    (r) =>
      comparable(r, catalogue.get(r.id)?.barcode ?? null) &&
      r.history[1]?.stock &&
      fresh(r.history[0].changedAt ?? r.history[0].at, 7 * 24) &&
      r.history[0].price < r.history[1].price,
  );
  const urgent = rows.filter((r) => r.advice).slice(0, 4);
  return (
    <>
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
    </>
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
  const days = daysBack(30),
    week = sales(orders, days.slice(-7)),
    month = sales(orders, days);
  const yesterday = sales(orders, days.slice(-2, -1)),
    paidToday = sales(orders, [today]);
  const queue = orders.filter((o) => !isTest(o)).map(orderGroup);
  const count = (group: string) => queue.filter((g) => g === group).length;
  const pending = count("kontrol") + count("tahsilat") + count("hazirlanacak");
  const warning =
    paymentConfigError() || !paymentConfigured()
      ? "Kartla ödeme kapalı."
      : paymentIsSandbox()
        ? "Kartla ödeme test modunda."
        : "";
  return (
    <>
      <div className="desk-bar live-strip">
        <Live ids={valid.map((o) => o.id)} />
        {(warning || !emailConfigured()) && (
          <p className="warn text-sm">
            {warning} {!emailConfigured() && "E-posta bildirimleri kapalı."}
          </p>
        )}
      </div>
      <div className="metrics">
        <Stat
          icon="basket"
          label="Bugünkü siparişler"
          value={recent.length}
          detail={recent.length ? "Yeni sipariş geldi" : "Henüz sipariş yok"}
          href="/admin/siparisler?filtre=bugun"
        />
        <Stat
          icon="package"
          label="İşlem bekleyenler"
          value={pending}
          detail={count("hazirlanacak") + " hazırlanacak"}
          href="/admin/siparisler"
        />
        <Stat
          icon="cart"
          label="Bugünkü satışlar"
          value={formatPrice(paidToday.total)}
          detail={"Dün " + formatPrice(yesterday.total)}
          href="/admin/siparisler?filtre=bugun"
        />
      </div>
      <div className="split wide">
        <SalesChart data={[...month.daily]} />
        <section>
          <div className="desk-bar">
            <h2 className="section-title">Açık siparişler</h2>
            <Link href="/admin/siparisler?filtre=tumu" className="jump">
              Tümü ↗
            </Link>
          </div>
          <Ring
            caption="Sipariş"
            items={[
              ["Hazırlanacak", count("hazirlanacak"), "/admin/siparisler?filtre=hazirlanacak"],
              ["Tahsilat", count("tahsilat"), "/admin/siparisler?filtre=tahsilat"],
              ["Kontrol", count("kontrol"), "/admin/siparisler?filtre=kontrol"],
              ["Kargoda", count("kargoda"), "/admin/siparisler?filtre=kargoda"],
            ]}
          />
        </section>
      </div>
      <div className="split lower">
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
        <Suspense fallback={<p className="note mt-6">Ürünler inceleniyor…</p>}>
          <Opportunities week={week} />
        </Suspense>
      </div>
    </>
  );
}
