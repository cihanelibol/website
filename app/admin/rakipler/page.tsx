import Catalog from "./Catalog";
import { matchOffers, origin } from "@/lib/teleskop";
import { petIndex } from "@/lib/teleskop-store";
import Image from "next/image";
import { primaryImage } from "@/lib/product-display";
import { Stat, Ring } from "../Widgets";
import AppIcon from "@/components/AppIcon";
import { requireAdmin } from "@/lib/auth";
import { getAllProducts } from "@/lib/easytrade";
const money = (value: number) => value.toLocaleString("tr-TR", { style: "currency", currency: "TRY" });
import { listings } from "@/lib/market-store";
import { shop, searches, automatic, comparable, median } from "@/lib/market";
import { readJson } from "@/lib/storage";
import type { Snapshot } from "@/lib/market-store";
import type { Query } from "../reports";
import { saveQuote } from "./actions";
import Link from "next/link";
const date = (t: number) =>
  new Date(t).toLocaleString("tr-TR", {
    timeZone: "Europe/Istanbul",
    dateStyle: "short",
    timeStyle: "short",
  });
export default async function Market({ searchParams }: Query) {
  await requireAdmin();
  const q = await searchParams;
  const [manual, products, index] = await Promise.all([
    listings(),
    getAllProducts().catch(() => null),
    petIndex(),
  ]);
  const catalog = new Map(products?.map((p) => [p.id, p]));
  const all = matchOffers(products ?? [], index, manual);
  const id = Number(q.id);
  if (!Number.isSafeInteger(id) || id < 1)
    return (
      <>
        {!products && <p className="warn">Gri Akvaryum kataloğu alınamadı.</p>}
        <Catalog all={all} catalog={catalog} index={index} q={q} />
      </>
    );
  const history = await readJson<Record<string, Snapshot>>("stock-history.json", {});
  const p = catalog.get(id);
  const photo = p ? primaryImage(p) : null;
  const rows = all
    .filter((x) => x.id === id)
    .sort(
      (a, b) =>
        Number(comparable(b, p?.barcode ?? null)) - Number(comparable(a, p?.barcode ?? null)) ||
        (a.history[0]?.price ?? Infinity) - (b.history[0]?.price ?? Infinity),
    );
  const prices = rows.filter((x) => comparable(x, p?.barcode ?? null)).map((x) => x.history[0].price);
  const mid = median(prices);
  return (
    <>
      <div className="desk-bar">
        <Link className="jump" href="/admin/rakipler">
          ← Tüm ürünler
        </Link>
        {p && (
          <a
            className="jump"
            target="_blank"
            rel="noreferrer"
            href={origin + "/arama?q=" + encodeURIComponent(p.barcode || p.name)}
          >
            Teleskop Pet’te ara ↗
          </a>
        )}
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
          {p && (
            <div className="sources">
              Ürünü ara{" "}
              {searches(p.name).map(([label, url]) => (
                <a key={label} className="jump" target="_blank" rel="noreferrer" href={url}>
                  {label} ↗
                </a>
              ))}
            </div>
          )}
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
                    {shop(row.url)} ↗
                  </a>
                  <strong>{latest?.price ? money(latest.price) : "—"}</strong>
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
                        {date(x.at)}
                        {x.own !== undefined ? " · Biz " + money(x.own) : ""} · Rakip{" "}
                        {x.price ? money(x.price) : "Fiyat yok"}{" "}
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
              <form action={saveQuote} className="grid gap-2 my-4">
                <input type="hidden" name="mode" value="track" />
                <input type="hidden" name="id" value={id} />
                <input
                  type="url"
                  className="field"
                  required
                  name="url"
                  placeholder="Hepsiburada, Trendyol, n11 veya pet mağazası ürün linki"
                  aria-label="Takip bağlantısı"
                />
                <button className="action">Barkodla kontrol et ve takibe al</button>
                <p className="note">
                  Pazaryeri erişimi engellerse fiyatı aşağıdan elle kaydedin. Doğrulanamayan fiyatlar
                  sıralamaya girmez.
                </p>
              </form>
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
