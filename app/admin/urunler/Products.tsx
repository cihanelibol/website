"use client";
import { useState } from "react";
import Link from "next/link";
import type { productRows } from "@/lib/retail";
import { formatPrice } from "@/lib/product-display";
const columns = {
  clicks: "Tıklama",
  shows: "Gösterim",
  views: "Görüntüleme",
  cart: "Sepete ekleme",
  qty: "Satılan",
  revenue: "Ciro",
  stock: "Stok",
};
type Column = keyof typeof columns;
export default function Products({
  rows,
  selected,
  days,
  measured,
}: {
  rows: ReturnType<typeof productRows>;
  selected: number;
  days: number;
  measured: boolean;
}) {
  const [query, setQuery] = useState(selected ? String(selected) : "");
  const [sort, setSort] = useState<Column>(measured ? "clicks" : "qty");
  const [limit, more] = useState(30);
  const [alerts, toggle] = useState(false);
  const filtered = rows
    .filter(
      (p) =>
        (!alerts || p.advice) &&
        (!query ||
          String(p.id) === query ||
          p.name.toLocaleLowerCase("tr-TR").includes(query.trim().toLocaleLowerCase("tr-TR"))),
    )
    .sort((a, b) => (b[sort] ?? -1) - (a[sort] ?? -1));
  const cols = Object.keys(columns) as Column[];
  return (
    <div className="panel products">
      <div className="desk-bar">
        <input
          className="field"
          type="search"
          aria-label="Ürün ara"
          placeholder="Ürün adı veya numarası"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <label className="text-sm">
          <input type="checkbox" checked={alerts} onChange={(e) => toggle(e.target.checked)} /> Önerisi olanlar
        </label>
        <select
          className="field"
          aria-label="Sırala"
          value={sort}
          onChange={(e) => setSort(e.target.value as Column)}
        >
          {cols.map((k) => (
            <option key={k} value={k}>
              {columns[k]} ↓
            </option>
          ))}
        </select>
      </div>
      <div className="flow">
        <table className="report">
          <thead>
            <tr>
              <th>{filtered.length} ürün</th>
              {[sort, ...cols.filter((k) => k !== sort)].map((k) => (
                <th key={k}>
                  <button onClick={() => setSort(k)}>
                    {columns[k]}
                    {k === sort ? " ↓" : ""}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filtered.slice(0, limit).map((p) => (
              <tr key={p.id}>
                <td>
                  <details open={selected === p.id || undefined}>
                    <summary className="jump">{p.name}</summary>
                    <div className="note my-2">
                      Fiyat {p.price === null ? "—" : formatPrice(p.price)}
                      <br />
                      Tıklama oranı {p.shows ? "%" + ((100 * p.clicks) / p.shows).toFixed(1) : "—"}
                      <br />
                      Görüntüleyen ziyaret {p.detail} <br />
                      Sepete geçen {p.detail ? "%" + ((100 * p.added) / p.detail).toFixed(1) : "—"}
                      <br />
                      Satın alan {p.detail ? "%" + ((100 * p.converted) / p.detail).toFixed(1) : "—"}
                      <br />
                      Günlük satış {(p.qty / days).toFixed(2)} adet
                      <br />
                      Stok süresi {p.cover === null ? "—" : p.cover + " gün"}
                      <br />
                      <Link className="jump" href={"/admin/rakipler?id=" + p.id}>
                        Fiyat karşılaştır
                      </Link>{" "}
                      · <Link href={"/urunler/" + p.id}>Ürünü aç ↗</Link>
                    </div>
                  </details>
                  {p.advice && <small className="warn">{p.advice}</small>}
                </td>
                {[sort, ...cols.filter((k) => k !== sort)].map((k) => (
                  <td key={k}>
                    {k === "revenue"
                      ? formatPrice(p.revenue)
                      : !measured && ["shows", "clicks", "views", "cart"].includes(k)
                        ? "—"
                        : (p[k] ?? "—")}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {filtered.length > limit && (
        <button className="jump" onClick={() => more(limit + 30)}>
          30 ürün daha göster
        </button>
      )}
      <p className="note mt-4">
        Sepete geçiş ve satın alma oranları aynı izinli ziyarette ürün detayını açanlar üzerinden hesaplanır. Satın
        alma için ödeme onayı sayfasına dönüş gerekir. Gösterim, kartın en az dörtte birinin ekranda görünmesidir.
        Tıklama oranı liste tıklamalarının gösterimlere oranıdır. Stok süresi seçilen dönemin günlük satış hızına
        göre tahmindir.
      </p>
    </div>
  );
}
