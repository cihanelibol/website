import Image from "next/image";
import { primaryImage } from "@/lib/product-display";
import { Stat, Ring } from "../Widgets";
import AppIcon from "@/components/AppIcon";
import { requireAdmin } from "@/lib/auth";
import { getAllProducts } from "@/lib/easytrade";
const money = (value: number) => value.toLocaleString("tr-TR", { style: "currency", currency: "TRY" });
import { listings } from "@/lib/market-store";
import { automatic, comparable, median } from "@/lib/market";
import { readJson } from "@/lib/storage";
import type { Snapshot } from "@/lib/market-store";
import type { Query } from "../reports";
import { saveQuote } from "./actions";
import Link from "next/link";
const date = (t: number) =>
  new Date(t).toLocaleString("tr-TR", { timeZone: "Europe/Istanbul", dateStyle: "short", timeStyle: "short" });
export default async function Market({ searchParams }: Query) {
  await requireAdmin();
  const q = await searchParams;
  const [all, products, history] = await Promise.all([
    listings(),
    getAllProducts().catch(() => null),
    readJson<Record<string, Snapshot>>("stock-history.json", {}),
  ]);
  const catalog = new Map(products?.map((p) => [p.id, p]));
  const id = Number(q.id) || all[0]?.id;
  const p = catalog.get(id);
  const photo = p ? primaryImage(p) : null;
  const rows = all.filter((x) => x.id === id);
  const prices = rows.filter((x) => comparable(x, p?.barcode ?? null)).map((x) => x.history[0].price);
  const mid = median(prices);
  const query = typeof q.ara === "string" ? q.ara.trim().toLocaleLowerCase("tr-TR") : "";
  const matches = query
    ? products
        ?.filter((p) => p.name.toLocaleLowerCase("tr-TR").includes(query) || p.barcode === query)
        .slice(0, 12)
    : [];
  const url = (id: number) => "/admin/rakipler?id=" + id;
  return (
    <>
      {query && (
        <section className="panel">
          <h2 className="section-title">“{query}” için sonuçlar</h2>
          {matches?.map((x) => (
            <Link key={x.id} className="line jump" href={url(x.id)}>
              {x.name}
            </Link>
          ))}
          {!matches?.length && "Ürün bulunamadı."}
        </section>
      )}
      <div className="track-list">
        <span>Takipte</span>
        {[...new Set(all.map((x) => x.id))].map((n) => (
          <Link key={n} href={url(n)} aria-current={id === n ? "true" : undefined}>
            {catalog.get(n)?.name ??
              { 3751296: "Sera ImmunPro Mini 250 ml", 3631840: "Seachem Prime 250 ml" }[n] ??
              "#" + n}
          </Link>
        ))}
      </div>
      {!p && <p className="note my-5">Güncel ürün bilgisi alınamadı. Karşılaştırma beklemede.</p>}
      {q.durum && (
        <p role="status" className="my-4">
          {q.durum === "ok"
            ? "Fiyat kaydedildi."
            : q.durum === "belirsiz"
              ? "Barkod, stok ve fiyat otomatik doğrulanamadı. Ürün sayfasından kontrol edip elle kaydedebilirsiniz."
              : "Kaydedilemedi. Ürün, barkod ve bağlantıyı kontrol edin."}
        </p>
      )}
      {p && (
        <>
          <div className="product-strip">
            {photo?.startsWith("/images/") ? (
              <Image alt="" src={photo} width={76} height={76} className="packshot" unoptimized />
            ) : (
              <span className="disc">
                <AppIcon name="package" size={25} />
              </span>
            )}
            <div className="flex-1">
              <h2 className="section-title">{p.name}</h2>
              <span className="note">Barkod {p.barcode || "eksik"}</span>
            </div>
            <a
              className="action"
              target="_blank"
              rel="noreferrer"
              href={
                "https://www.google.com/search?q=" +
                encodeURIComponent(
                  (p.barcode ? '"' + p.barcode + '" ' : p.name) + " fiyat TL -site:griakvaryum.com",
                )
              }
            >
              İnternette rakip bul ↗
            </a>
          </div>
          <div className="metrics">
            <Stat
              icon="basket"
              label="Bizim fiyatımız"
              value={money(p.price_with_tax)}
              detail={p.stock_quantity + " adet stokta"}
              href={"/urunler/" + id}
            />
            <Stat
              icon="filter"
              label="En düşük fiyat"
              value={mid ? money(Math.min(...prices)) : "—"}
              detail={prices.length ? prices.length + " geçerli teklif" : "Geçerli teklif yok"}
            />
            <Stat
              icon="cart"
              label="Piyasa medyanı"
              value={mid ? money(mid) : "—"}
              detail={
                mid
                  ? "Farkımız " +
                    (p.price_with_tax > mid ? "+" : "") +
                    ((p.price_with_tax / mid - 1) * 100).toFixed(1) +
                    "%"
                  : "Karşılaştırma bekleniyor"
              }
            />
          </div>
        </>
      )}
      <div className="split wide market-grid">
        <section>
          <div className="desk-bar">
            <h2 className="section-title">Rakip teklifleri</h2>
            <span className="pill">{rows.length} bağlantı</span>
          </div>
          {!rows.length && <p className="note">Bu ürüne henüz rakip eklenmedi.</p>}
          <p className="note">
            Yalnızca aynı barkodla son 72 saatte doğrulanan, stokta olan teklifler. Kargo hariç.
          </p>
          {rows.map((row) => {
            const latest = row.history[0],
              ok = comparable(row, p?.barcode ?? null);
            return (
              <div key={row.url} className="quote">
                <div className="line border-none">
                  <span className="disc">
                    {new URL(row.url).hostname.replace(/^www\./, "")[0].toLocaleUpperCase("tr-TR")}
                  </span>
                  <a className="jump flex-1" href={row.url} rel="noreferrer" target="_blank">
                    {new URL(row.url).hostname} ↗
                  </a>
                  <strong>{latest ? money(latest.price) : "—"}</strong>
                  <span className={ok ? "pill" : "pill neutral"}>
                    {row.failed
                      ? "Doğrulanamadı"
                      : !latest
                        ? "Kontrol bekliyor"
                        : !latest.stock
                          ? "Stok yok"
                          : ok
                            ? "Stokta"
                            : "Yeniden doğrula"}
                  </span>
                  {automatic(row.url) && p && (
                    <form action={saveQuote}>
                      <input type="hidden" name="mode" value="check" />
                      <input type="hidden" name="id" value={id} />
                      <input type="hidden" name="url" value={row.url} />
                      <button className="field">Kontrol et</button>
                    </form>
                  )}
                </div>
                {!latest && row.reference && (
                  <p className="note">
                    Ön araştırma · {row.reference.date} · {money(row.reference.price)} ·{" "}
                    {row.reference.stock ? "Sepete eklenebiliyordu" : "Stok yoktu"} · Karşılaştırma dışı
                  </p>
                )}
                {latest && (
                  <details className="note">
                    <summary>
                      {date(latest.at)} · {latest.manual ? "Elle" : "Otomatik"} · Fiyat geçmişi
                    </summary>
                    {row.history.map((x) => (
                      <p key={x.at}>
                        {date(x.at)} · Biz {money(x.own)} · Rakip {money(x.price)}{" "}
                        {x.shipping !== undefined ? " · Kargoyla " + money(x.price + x.shipping) : ""} ·{" "}
                        {x.stock ? "Stokta" : "Stok yok"}
                      </p>
                    ))}
                  </details>
                )}
              </div>
            );
          })}
          {p?.barcode && (
            <details className="mt-6" open={!rows.length}>
              <summary className="jump">Rakip ekle veya fiyat güncelle</summary>
              <form action={saveQuote} className="grid gap-3 mt-4 max-w-xl text-sm">
                <input type="hidden" name="id" value={id} />
                <input
                  className="field"
                  name="url"
                  type="url"
                  placeholder="https://… rakip ürün adresi"
                  aria-label="Ürün adresi"
                  required
                />
                <input
                  className="field"
                  name="barcode"
                  placeholder="Rakip sayfasındaki barkod"
                  aria-label="Rakip barkodu"
                  required
                />
                <input
                  className="field"
                  type="number"
                  name="price"
                  step="0.01"
                  min="0.01"
                  placeholder="KDV dahil fiyat (TL)"
                  aria-label="Rakip fiyatı"
                  required
                />
                <input
                  className="field"
                  type="number"
                  name="shipping"
                  min="0"
                  step="0.01"
                  placeholder="Kargo (TL), bilinmiyorsa boş bırakın"
                  aria-label="Kargo"
                />
                <label>
                  <input name="stock" type="checkbox" /> Stokta ve sipariş verilebiliyor
                </label>
                <button className="action">Fiyatı kaydet</button>
              </form>
            </details>
          )}
        </section>
        <section>
          <h2 className="section-title">Teklif durumu</h2>
          <Ring
            caption="Bağlantı"
            items={[
              ["Geçerli", prices.length],
              ["Stok yok", rows.filter((r) => !r.failed && r.history[0]?.stock === false).length],
              [
                "Bekliyor",
                rows.filter(
                  (r) => !r.failed && r.history[0]?.stock !== false && !comparable(r, p?.barcode ?? null),
                ).length,
              ],
              ["Doğrulanamadı", rows.filter((r) => r.failed).length],
            ]}
          />
        </section>
      </div>
      <details className="panel">
        <summary className="jump">Kendi fiyat ve stok geçmişimiz</summary>
        {Object.keys(history).length === 0 && <p className="note">İlk katalog kaydı bekleniyor.</p>}
        {Object.entries(history)
          .reverse()
          .map(
            ([d, s]) =>
              s[id] && (
                <p key={d}>
                  {d} · {money(s[id][0])} · {s[id][1]} adet
                </p>
              ),
          )}
      </details>
    </>
  );
}
