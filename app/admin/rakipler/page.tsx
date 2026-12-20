import { requireAdmin } from "@/lib/auth";
import { getAllProducts } from "@/lib/easytrade";
import { formatPrice as money } from "@/lib/product-display";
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
      <h2 className="headline">Rakip analizi</h2>
      <form className="flex gap-2 my-5">
        <input
          className="field min-w-0 grow"
          name="ara"
          defaultValue={query}
          placeholder="Katalogda ürün adı veya barkod ara"
          aria-label="Katalogda ara"
        />
        <button className="action">Ara</button>
      </form>
      {query && (
        <div className="mb-5">
          {matches?.map((x) => (
            <Link key={x.id} className="line jump" href={url(x.id)}>
              {x.name}
            </Link>
          ))}
          {!matches?.length && "Ürün bulunamadı."}
        </div>
      )}
      <div className="flex flex-wrap gap-4">
        {[...new Set(all.map((x) => x.id))].map((n) => (
          <Link key={n} href={url(n)} className={"jump " + (id === n ? "underline" : "")}>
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
          <h3 className="section-title">{p.name}</h3>
          <div className="desk-bar">
            <span className="note">
              Barkod {p.barcode || "eksik"} · Stok {p.stock_quantity}
            </span>
            <a
              className="jump"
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
          <div className="band">
            <div>
              <span className="note">Bizim fiyatımız</span>
              <strong>{money(p.price_with_tax)}</strong>
            </div>
            <div>
              <span className="note">En düşük</span>
              <strong>{mid ? money(Math.min(...prices)) : "—"}</strong>
            </div>
            <div>
              <span className="note">Medyan · {prices.length} teklif</span>
              <strong>{mid ? money(mid) : "—"}</strong>
            </div>
            <div>
              <span className="note">Medyana göre farkımız</span>
              <strong>
                {mid
                  ? (p.price_with_tax > mid ? "+" : "") + ((p.price_with_tax / mid - 1) * 100).toFixed(1) + "%"
                  : "—"}
              </strong>
            </div>
          </div>
        </>
      )}
      <p className="note">Yalnızca aynı barkodla son 72 saatte doğrulanan, stokta olan teklifler. Kargo hariç.</p>
      {rows.map((row) => {
        const latest = row.history[0],
          ok = comparable(row, p?.barcode ?? null);
        return (
          <div key={row.url} className="py-3 border-b border-slate-400/20">
            <div className="line border-none">
              <a className="jump flex-1" href={row.url} rel="noreferrer" target="_blank">
                {new URL(row.url).hostname} ↗
              </a>
              <strong>{latest ? money(latest.price) : "—"}</strong>
              <span>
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
                  <button className="jump">Kontrol et</button>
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
      <details className="mt-5">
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
