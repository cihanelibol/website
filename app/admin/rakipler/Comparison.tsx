"use client";
import { useRef, useState } from "react";
import Link from "next/link";
import AppIcon from "@/components/AppIcon";
import type { PetEntry } from "@/lib/teleskop";

type Item = {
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
  const delta = difference(row);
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
                  {r.pet?.price ? "TP " + money(r.pet.price) : r.min ? money(r.min) : "—"}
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
            Teleskop Pet<b>{money(pet?.price || undefined)}</b>
            {pet && (!current ? "Güncel değil" : pet.stock ? "Stokta" : "Tükendi")}
          </div>
          <div>
            En düşük<b>{money(min)}</b>
            {delta !== null && percent(delta) + " fark"}
          </div>
        </div>
        <div className="period">
          <button aria-pressed={!history} onClick={() => showHistory(false)}>
            Genel bakış
          </button>
          {pet && (
            <button aria-pressed={history} onClick={() => showHistory(true)}>
              Fiyat geçmişi
            </button>
          )}
        </div>
        {history && pet ? (
          <div>
            {pet.changes.map(([t, v, s]) => (
              <p className="line" key={t}>
                {date(t)} · {v ? money(v) : "Fiyat yok"} · {s ? "Stokta" : "Tükendi"}
              </p>
            ))}
          </div>
        ) : (
          <>
            <div className="insight">
              <b>Fiyat değerlendirmesi</b>
              <p>
                {product && min
                  ? product.price === min
                    ? "Fiyatımız en düşük teklifle aynı."
                    : "Fiyatımız stoktaki en düşük tekliften " +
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
