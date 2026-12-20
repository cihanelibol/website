import SyncPet from "./SyncPet";
import { dayKey } from "@/lib/retail";
import Link from "next/link";
import { comparable, fresh, type Listing } from "@/lib/market";
import { ambiguousCodes, origin, type PetIndex, type PetEntry } from "@/lib/teleskop";
import { Stat } from "../Widgets";
import type { Query } from "../reports";
type Product = {
  id: number;
  name: string;
  barcode: string | null;
  price_with_tax: number;
  stock_quantity: number;
};
type Row = { name: string; barcode: string; product?: Product; pet?: PetEntry; links: Listing[]; min?: number };
const money = (v: number) => v.toLocaleString("tr-TR", { style: "currency", currency: "TRY" });
const date = (n: number) =>
  new Date(n).toLocaleString("tr-TR", { timeZone: "Europe/Istanbul", dateStyle: "short", timeStyle: "short" });
const norm = (s: string) =>
  s.toLocaleLowerCase("tr-TR").normalize("NFD").replace(/\p{M}/gu, "").replaceAll("ı", "i");
export default function Catalog({
  all,
  catalog,
  index,
  q,
}: {
  all: Listing[];
  catalog: Map<number, Product>;
  index: PetIndex;
  q: Awaited<Query["searchParams"]>;
}) {
  const pets = Object.values(index.items);
  const duplicates = new Set([...ambiguousCodes(pets), ...ambiguousCodes([...catalog.values()])]);
  const petTab = q.katalog === "teleskop";
  const filter = typeof q.filtre === "string" ? q.filtre : "";
  const search = typeof q.ara === "string" ? q.ara.trim() : "";
  const terms = norm(search).split(/\s+/);
  const grouped = new Map<number, Listing[]>(),
    matched = new Map<string, Product>();
  for (const row of all) {
    const p = catalog.get(row.id);
    if (!p) continue;
    const group = grouped.get(row.id) ?? [];
    group.push(row);
    grouped.set(row.id, group);
    if (index.items[row.url]?.barcode === p.barcode) matched.set(row.url, p);
  }
  function build(product?: Product, pet?: PetEntry): Row {
    const links = product ? (grouped.get(product.id) ?? []) : [];
    const valid = links.filter((x) => (!pet || x.url === pet.url) && comparable(x, product?.barcode ?? null));
    let entry = pet ?? links.map((x) => index.items[x.url]).find((x) => x && x.barcode === product?.barcode);
    const latest = links.find((x) => x.url === entry?.url)?.history[0];
    if (entry && latest && latest.at > entry.at)
      entry = {
        ...entry,
        price: latest.price,
        stock: latest.stock,
        at: latest.at,
        changes: [[latest.at, latest.price, latest.stock], ...entry.changes],
      };
    return {
      name: pet?.name ?? product!.name,
      barcode: pet?.barcode ?? product?.barcode ?? "",
      product,
      links,
      pet: entry,
      min: valid.length ? Math.min(...valid.map((x) => x.history[0].price)) : undefined,
    };
  }
  const rows = petTab ? pets.map((x) => build(matched.get(x.url), x)) : [...catalog.values()].map((p) => build(p));
  const above = (r: Row) => !!r.product && !!r.min && r.product.price_with_tax > r.min;
  const filtered = rows
    .filter((r) => {
      if (filter === "matched" && (!r.pet || !r.product)) return false;
      if (filter === "missing" && r.pet && r.product) return false;
      if (filter === "higher" && !above(r)) return false;
      if (filter === "stock" && (!r.pet?.stock || !fresh(r.pet.at))) return false;
      const hay = norm([r.name, r.barcode, r.product?.name, r.pet?.name].join(" "));
      return terms.every((term) => hay.includes(term));
    })
    .sort(
      (a, b) =>
        Number(!!b.min) - Number(!!a.min) || b.links.length - a.links.length || a.name.localeCompare(b.name, "tr"),
    );
  const pages = Math.max(1, Math.ceil(filtered.length / 30));
  const page = Math.min(pages, Math.max(1, Math.floor(Number(q.sayfa) || 1)));
  function url(n: number, tp = petTab, kind = filter) {
    const params = new URLSearchParams({ katalog: tp ? "teleskop" : "gri", sayfa: String(n) });
    if (kind) params.set("filtre", kind);
    if (search) params.set("ara", search);
    return "/admin/rakipler?" + params;
  }
  return (
    <>
      <div className="metrics">
        <Stat
          label="Gri Akvaryum"
          icon="fish"
          value={catalog.size}
          detail="Katalogdaki ürün"
          href={url(1, false, "")}
        />
        <Stat
          label="Teleskop Pet"
          icon="package"
          value={pets.length}
          detail="Takip edilen ürün"
          href={url(1, true, "")}
        />
        <Stat
          label="Ortak ürünler"
          icon="filter"
          value={new Set([...matched.values()].map((p) => p.id)).size}
          detail="Barkod eşleşmesi"
          href={url(1, false, "matched")}
        />
      </div>
      <section className="panel watchlist">
        <div className="desk-bar">
          <div className="period">
            <Link className={!petTab ? "selected" : ""} href={url(1, false, "")}>
              Bizim ürünlerimiz
            </Link>
            <Link className={petTab ? "selected" : ""} href={url(1, true, "")}>
              Teleskop Pet
            </Link>
          </div>
          <a href={origin} target="_blank" rel="noreferrer" className="jump">
            Teleskop Pet’i aç ↗
          </a>
        </div>
        {(!index.completed || dayKey(index.completed) !== dayKey()) && <SyncPet started={!!index.queue.length} />}
        <form key={search + filter + petTab} className="watch-tools">
          <input name="katalog" type="hidden" value={petTab ? "teleskop" : "gri"} />
          <input
            type="search"
            name="ara"
            defaultValue={search}
            className="field"
            placeholder="Ürün veya barkod ara"
            aria-label="Listede ara"
          />
          <select name="filtre" defaultValue={filter} className="field" aria-label="Teklif filtresi">
            <option value="">Tüm ürünler</option>
            <option value="matched">Ortak ürünler</option>
            <option value="missing">Eşleşmeyenler</option>
            <option value="higher">Bizde daha pahalı</option>
            <option value="stock">Teleskop Pet’te stokta</option>
          </select>
          <button className="action">Uygula</button>
          {(filter || search) && (
            <Link className="jump" href={petTab ? "?katalog=teleskop" : "/admin/rakipler"}>
              Temizle
            </Link>
          )}
        </form>
        <p className="note">
          {index.completed
            ? "Son tarama " + date(index.completed)
            : index.started
              ? "Katalog taranıyor · " + pets.length + " kayıt"
              : "İlk Teleskop Pet taraması bekleniyor."}{" "}
          {index.errors > 0 && index.errors + " sayfa okunamadı."} En düşük fiyat, son 72 saatte doğrulanan
          stoktaki {petTab ? "Teleskop Pet teklifini" : "rakip tekliflerini"} esas alır.
        </p>
        <div className="flow">
          <table className="report">
            <thead>
              <tr>
                <th>{filtered.length} ürün</th>
                <th>Bizim fiyat</th>
                <th>Bizim stok</th>
                <th>Teleskop Pet</th>
                <th>En düşük</th>
                <th>Farkımız</th>
              </tr>
            </thead>
            <tbody>
              {filtered.slice((page - 1) * 30, page * 30).map(({ name, barcode, product: p, pet, min }) => {
                const delta = min && p ? (p.price_with_tax / min - 1) * 100 : null;
                return (
                  <tr key={petTab ? pet!.url : p!.id}>
                    <td>
                      {p ? (
                        <Link prefetch={false} href={"/admin/rakipler?id=" + p.id} className="jump">
                          {name}
                        </Link>
                      ) : (
                        <a className="jump" href={pet?.url} target="_blank" rel="noreferrer">
                          {name} ↗
                        </a>
                      )}
                      <small className="block note">
                        {barcode || "Barkod yok"}{" "}
                        {duplicates.has(barcode) ? " · Tekrarlanan barkod" : !p && " · Eşleşmedi"}
                      </small>
                    </td>
                    <td>{p ? money(p.price_with_tax) : "—"}</td>
                    <td>{p?.stock_quantity ?? "—"}</td>
                    <td>
                      {pet ? (
                        <>
                          <a className="jump" target="_blank" rel="noreferrer" href={pet.url}>
                            {pet.price ? money(pet.price) : "Fiyat yok"} ↗
                          </a>
                          <small className="block note">
                            {!fresh(pet.at) ? "Güncel değil" : pet.stock ? "Stokta" : "Stok yok"}
                          </small>
                          <details className="note">
                            <summary>{date(pet.at)}</summary>
                            {pet.changes.map(([t, v, s]) => (
                              <p key={t}>
                                {date(t)} · {v ? money(v) : "Fiyat yok"} · {s ? "Stokta" : "Tükendi"}
                              </p>
                            ))}
                          </details>
                        </>
                      ) : (
                        "Eşleşmedi"
                      )}
                    </td>
                    <td>{min ? money(min) : "—"}</td>
                    <td>
                      {delta !== null ? (
                        <span className={delta > 0 ? "pill neutral" : "pill"}>
                          {delta > 0 ? "+" : ""}
                          {delta.toFixed(1)}%
                        </span>
                      ) : (
                        "—"
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {!filtered.length && <p className="note">Gösterilecek ürün bulunamadı.</p>}
        <nav className="desk-bar" aria-label="Katalog sayfaları">
          <span className="note">
            {page} / {pages} sayfa
          </span>
          <div className="flex gap-5">
            {page > 1 && (
              <Link className="jump" href={url(page - 1)}>
                ← Önceki
              </Link>
            )}
            {page < pages && (
              <Link className="jump" href={url(page + 1)}>
                Sonraki →
              </Link>
            )}
          </div>
        </nav>
      </section>
    </>
  );
}
