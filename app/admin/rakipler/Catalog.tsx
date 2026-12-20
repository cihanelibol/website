import Comparison from "./Comparison";
import type { EtProduct as Product } from "@/lib/easytrade";
import { primaryImage } from "@/lib/product-display";
import SyncPet from "./SyncPet";
import { dayKey } from "@/lib/retail";
import Link from "next/link";
import { markets, domain, ranked, comparable, fresh, type Listing } from "@/lib/market";
import { ambiguousCodes, origin, type PetIndex, type PetEntry } from "@/lib/teleskop";
import { Stat } from "../Widgets";
import type { Query } from "../reports";
type Row = {
  name: string;
  barcode: string;
  product?: Product;
  pet?: PetEntry;
  links: Listing[];
  min?: number;
};

const date = (n: number) =>
  new Date(n).toLocaleString("tr-TR", {
    timeZone: "Europe/Istanbul",
    dateStyle: "short",
    timeStyle: "short",
  });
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
  const source = typeof q.magaza === "string" && /^[a-z0-9.-]+$/.test(q.magaza) ? q.magaza : "";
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
    const valid = links.filter(
      (x) => (!source || domain(x.url) === source) && comparable(x, product?.barcode ?? null),
    );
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
  const rows = petTab
    ? pets.map((x) => build(matched.get(x.url), x))
    : [...catalog.values()].map((p) => build(p));
  const above = (r: Row) => !!r.product && !!r.min && r.product.price_with_tax > r.min;
  const filtered = rows
    .filter((r) => {
      if (source && !r.links.some((x) => domain(x.url) === source && x.barcode === r.product?.barcode))
        return false;
      if (
        filter === "multiple" &&
        new Set(r.links.filter((x) => comparable(x, r.product?.barcode ?? null)).map((x) => domain(x.url)))
          .size < 2
      )
        return false;
      if (filter === "matched" && (!r.pet || !r.product)) return false;
      if (filter === "missing" && r.pet && r.product) return false;
      if (filter === "higher" && !above(r)) return false;
      if (filter === "stock" && (!r.pet?.stock || !fresh(r.pet.at))) return false;
      const hay = norm([r.name, r.barcode, r.product?.name, r.pet?.name].join(" "));
      return terms.every((term) => hay.includes(term));
    })
    .sort(
      (a, b) =>
        Number(!!b.min) - Number(!!a.min) ||
        b.links.length - a.links.length ||
        a.name.localeCompare(b.name, "tr"),
    );
  const pages = Math.max(1, Math.ceil(filtered.length / 30));
  const page = Math.min(pages, Math.max(1, Math.floor(Number(q.sayfa) || 1)));
  function url(n: number, tp = petTab, kind = filter) {
    const params = new URLSearchParams({ katalog: tp ? "teleskop" : "gri", sayfa: String(n) });
    if (kind) params.set("filtre", kind);
    if (source) params.set("magaza", source);
    if (search) params.set("ara", search);
    return "/admin/rakipler?" + params;
  }
  return (
    <>
      <div className="metrics catalog-stats">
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
          detail="Teleskop ile eşleşen"
          href={url(1, false, "matched")}
        />
        <Stat
          label="Bizde daha pahalı"
          icon="basket"
          value={rows.filter(above).length}
          detail="Seçili katalogda"
          href={url(1, petTab, "higher")}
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
        {(!index.completed || dayKey(index.completed) !== dayKey()) && (
          <SyncPet started={!!index.queue.length} />
        )}
        <form key={search + filter + petTab + source} className="watch-tools">
          <strong className="count">{filtered.length} ürün</strong>
          <input name="katalog" type="hidden" value={petTab ? "teleskop" : "gri"} />
          <input
            type="search"
            name="ara"
            defaultValue={search}
            className="field"
            placeholder="Ürün veya barkod ara"
            aria-label="Listede ara"
          />
          <select name="magaza" className="field" aria-label="Mağaza" defaultValue={source}>
            <option value="">Tüm mağazalar</option>
            {[...new Set([...Object.keys(markets), ...all.map((x) => domain(x.url))])].map((host) => (
              <option key={host} value={host}>
                {markets[host] ?? host}
              </option>
            ))}
          </select>
          <select name="filtre" defaultValue={filter} className="field" aria-label="Teklif filtresi">
            <option value="">Tüm ürünler</option>
            <option value="multiple">En az iki mağaza</option>
            <option value="matched">Teleskop ile ortak</option>
            <option value="missing">Eşleşmeyenler</option>
            <option value="higher">Bizde daha pahalı</option>
            <option value="stock">Teleskop Pet’te stokta</option>
          </select>
          <button className="action">Uygula</button>
          {(filter || search || source) && (
            <Link className="jump" href={petTab ? "?katalog=teleskop" : "/admin/rakipler"}>
              Temizle
            </Link>
          )}
        </form>
        {!!filtered.length && (
          <Comparison
            key={JSON.stringify([page, petTab, search, filter, source])}
            rows={filtered
              .slice((page - 1) * 30, page * 30)
              .map(({ name, barcode, product, pet, min, links }) => ({
                offers: ranked(links, product?.barcode ?? null),
                source,
                name,
                barcode,
                product: product && {
                  id: product.id,
                  photo: primaryImage(product),
                  price: product.price_with_tax,
                  stock: product.stock_quantity,
                },
                pet,
                min,
                duplicate: duplicates.has(barcode),
                current: !!pet && fresh(pet.at),
              }))}
          />
        )}
        {!filtered.length && (
          <p className="note">
            Kayıtlı teklif bulunamadı. Tüm mağazalardan ürünü seçip mağazada arayın veya Tüm teklifler
            bölümünden ürün bağlantısını ekleyin.
          </p>
        )}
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
        <p className="note">
          {index.completed
            ? "Teleskop Pet taraması " + date(index.completed)
            : index.started
              ? "Katalog taranıyor · " + pets.length + " kayıt"
              : "İlk Teleskop Pet taraması bekleniyor."}{" "}
          {index.errors > 0 && index.errors + " sayfa okunamadı."} En düşük fiyat, son 72 saatte doğrulanan
          stokta olan tekliflere göre hesaplanır. Kargo hariç.
        </p>
      </section>
    </>
  );
}
