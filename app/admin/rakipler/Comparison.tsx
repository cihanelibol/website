"use client";
import { shop, domain, searches, markets, type ranked } from "@/lib/market";

import { useRef, useState } from "react";
import Link from "next/link";
import AppIcon from "@/components/AppIcon";
import type { PetEntry } from "@/lib/teleskop";

type Item = {
  offers: ReturnType<typeof ranked>;
  source: string;
  name: string;
  barcode: string;
  product?: { id: number; price: number; stock: number };
  pet?: PetEntry;
  min?: number;
  duplicate: boolean;
  current: boolean;
};
const money = (v?: number) =>
  v == null ? "—" : v.toLocaleString("tr-TR", { style: "currency", currency: "TRY" });
const date = (n: number) =>
  new Date(n).toLocaleString("tr-TR", {
    timeZone: "Europe/Istanbul",
    dateStyle: "short",
    timeStyle: "short",
  });
function difference({ product, min }: Item) {
  if (!product || !min) return null;
  return product.price / min - 1;
}
function percent(value: number) {
  return value.toLocaleString("tr-TR", {
    style: "percent",
    signDisplay: "exceptZero",
    maximumFractionDigits: 1,
    minimumFractionDigits: 1,
  });
}
export default function Comparison({ rows }: { rows: Item[] }) {
  const [active, select] = useState(0);
  const [history, showHistory] = useState(false);
  const detail = useRef<HTMLElement>(null);
  const row = rows[active] ?? rows[0];
  const { name, product, pet, min, barcode, duplicate, current } = row;
  const changes = row.offers.flatMap((o) =>
    o.changes.map(([at, price, stock]) => ({ at, price, stock, store: shop(o.url), url: o.url })),
  );
  if (!product && pet)
    for (const [at, price, stock] of pet.changes)
      changes.push({ at, price, stock, store: shop(pet.url), url: pet.url });
  const delta = difference(row);
  const cheapest = row.offers.find((o) => o.ok && (!row.source || domain(o.url) === row.source));
  return (
    <div className="comparison">
      <div className="choices" aria-label="Ürünler">
        <div className="choice-caption">Fiyat karşılaştırması</div>
        {rows.map((r, i) => {
          const diff = difference(r);
          return (
            <button
              type="button"
              key={r.pet?.url ?? r.product?.id}
              aria-pressed={i === active}
              onClick={() => {
                select(i);
                showHistory(false);
                if (window.matchMedia("(max-width: 900px)").matches)
                  detail.current?.scrollIntoView({ block: "nearest" });
              }}
            >
              <AppIcon name="package" size={17} />
              <span>
                <b>{r.name}</b>
                <small>
                  {r.product ? "Bizim fiyat " + money(r.product.price) : "Kataloğumuzda yok"} ·{" "}
                  {r.min
                    ? shop(r.offers.find((o) => o.ok && (!r.source || domain(o.url) === r.source))!.url) +
                      " " +
                      money(r.min)
                    : "Geçerli teklif yok"}
                </small>
              </span>
              <em data-high={diff !== null && diff > 0}>{diff === null ? "—" : percent(diff)}</em>
            </button>
          );
        })}
      </div>
      <article ref={detail} aria-live="polite">
        <div className="item-title">
          <span className="disc">
            <AppIcon name="package" size={19} />
          </span>
          <div>
            <h2>{name}</h2>
            <p className="note">
              {barcode || "Barkod yok"}
              {duplicate ? " · Tekrarlanan barkod" : pet && product ? " · Barkod eşleşti" : ""}
            </p>
          </div>
        </div>
        <div className="compare-prices">
          <div>
            Bizim fiyat<b>{money(product?.price)}</b>
            {product && product.stock + " adet"}
          </div>
          <div>
            {product ? (
              <>
                Mağaza<b>{new Set(row.offers.filter((o) => o.ok).map((o) => domain(o.url))).size}</b>Stokta
              </>
            ) : (
              <>
                Teleskop Pet<b>{money(pet?.price || undefined)}</b>
                {pet && (!current ? "Güncel değil" : pet.stock ? "Stokta" : "Tükendi")}
              </>
            )}
          </div>
          <div>
            {row.source ? (markets[row.source] ?? row.source) : "En düşük"}
            <b>{money(min)}</b>
            {delta !== null && percent(delta) + " fark"}
          </div>
        </div>
        <div className="period">
          <button aria-pressed={!history} onClick={() => showHistory(false)}>
            Genel bakış
          </button>
          {changes.length > 0 && (
            <button aria-pressed={history} onClick={() => showHistory(true)}>
              Fiyat geçmişi
            </button>
          )}
        </div>
        {history ? (
          <div>
            {changes
              .sort((a, b) => b.at - a.at)
              .map(({ at: t, price: v, stock: s, store, url }) => (
                <p className="line" key={url + t}>
                  {store} · {date(t)} · {v ? money(v) : "Fiyat yok"} · {s ? "Stokta" : "Tükendi"}
                </p>
              ))}
          </div>
        ) : (
          <>
            {row.offers.map((o) => (
              <div className="vendor" key={o.url}>
                <a className="jump" href={o.url} target="_blank" rel="noreferrer">
                  {shop(o.url)} ↗
                </a>
                <strong>{money(o.price)}</strong>
                <small className={o.ok ? "" : "note"}>
                  {o.failed
                    ? "Doğrulanamadı"
                    : !o.at
                      ? "Bekliyor"
                      : !o.stock
                        ? "Stok yok"
                        : !o.ok
                          ? "Eski fiyat"
                          : o.price === min && (!row.source || domain(o.url) === row.source)
                            ? "En düşük"
                            : "Stokta"}
                </small>
                {o.at && (
                  <small className="note">
                    {date(o.at)} · {o.manual ? "Elle" : "Otomatik"}
                  </small>
                )}
              </div>
            ))}
            <div className="insight">
              <b>Fiyat değerlendirmesi</b>
              <p>
                {product && min
                  ? product.price === min
                    ? "Fiyatımız en düşük teklifle aynı."
                    : "Fiyatımız " +
                      (cheapest ? shop(cheapest.url) : "rakip") +
                      " fiyatından " +
                      money(Math.abs(product.price - min)) +
                      (product.price > min ? " daha yüksek." : " daha düşük.")
                  : duplicate
                    ? "Aynı barkoda sahip birden fazla kayıt var. Ürünleri kontrol edin."
                    : !product
                      ? "Bu ürün için kataloğumuzda doğrulanmış bir eşleşme yok."
                      : "Karşılaştırma için güncel ve stokta bir teklif bulunamadı."}
              </p>
            </div>
            {pet && <p className="note">Son kontrol · {date(pet.at)}</p>}
          </>
        )}
        <div className="sources">
          <span>Ürünü ara</span>
          {searches(name).map(([title, url]) => (
            <a key={title} className="jump" target="_blank" rel="noreferrer" href={url}>
              {title} ↗
            </a>
          ))}
        </div>
        <div className="sources">
          {product && (
            <Link className="action" prefetch={false} href={"/admin/rakipler?id=" + product.id}>
              Tüm teklifler →
            </Link>
          )}
          {pet && (
            <a href={pet.url} className="jump" target="_blank" rel="noreferrer">
              Teleskop Pet ↗
            </a>
          )}
        </div>
      </article>
    </div>
  );
}
