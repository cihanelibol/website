import AppIcon from "@/components/AppIcon";
import Link from "next/link";
import { getArticle } from "@/lib/rehber";
import { Suspense } from "react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import ProductCard from "@/components/ProductCard";
import SortSelect from "@/app/urunler/SortSelect";
import JsonLd from "@/components/JsonLd";
import { BRANDS } from "@/lib/catalog";
import { catalogUrl as pageUrl, type CatalogParams } from "@/lib/catalog-seo";
import { getCatalogSelection } from "@/lib/catalog-selection";
import { breadcrumbs } from "@/lib/seo";

export default async function CatalogPage({ searchParams }: { searchParams: Promise<CatalogParams> }) {
  const { category, groupKey, brandSlug, search, onlyInStock, sort, groups, activeCategory, activeGroup, brandCounts, categoryCounts, groupCounts, products, total, lastPage, page, heading, description, content, base, hasFilters } = await getCatalogSelection(await searchParams);
  const brands = BRANDS.filter(b => brandSlug === b.slug || brandCounts.get(b.slug));
  const orderedGroups = groups.toSorted((a, b) => Number(b === activeGroup) - Number(a === activeGroup));
  const sidebar = (inputId: string) => (
    <div className="store-catalog-filters">
      {/* Arama */}
      <form action="/urunler" className="store-filter-search">
        {groupKey && <input type="hidden" name="grup" value={groupKey} />}
        {category && <input type="hidden" name="kategori" value={category} />}
        {sort !== "default" && (
          <input type="hidden" name="sirala" value={sort} />
        )}
        {brandSlug && <input type="hidden" name="marka" value={brandSlug} />}
        {!onlyInStock && <input type="hidden" name="stok" value="0" />}
        <label htmlFor={inputId}>
          {activeCategory || activeGroup ? "Bu kategoride ara" : "Ürün ara"}
        </label>
        <div>
          <input type="search" id={inputId} name="q" defaultValue={search ?? ""}
            placeholder="Ürün adı veya kod" title="Ürün adı, kod veya barkod ile ara" />
          <button type="submit" aria-label="Ara"><AppIcon name="search" size={18} /></button>
        </div>
      </form>

      <Link href={pageUrl({ ...base, stok: !onlyInStock })} className="store-filter-stock"
        aria-label={onlyInStock ? "Stokta olmayanları göster" : "Stokta olmayanları gizle"}>
        Stokta olmayanları göster
        <span aria-hidden="true" data-checked={!onlyInStock} />
      </Link>

      {brands.length > 0 && (
        <details className="store-filter-brands" open={!!brandSlug || brands.length <= 4}>
          <summary>Markalar</summary>
          <nav aria-label="Markalar">
            {brands.map(brand => {
              const selected = brandSlug === brand.slug;
              return (
                <Link key={brand.slug} href={pageUrl({ ...base, marka: selected ? undefined : brand.slug })}
                  aria-current={selected ? "true" : undefined}>
                  <span>{brand.label}</span>
                  <span className="store-count">{brandCounts.get(brand.slug)}</span>
                </Link>
              );
            })}
          </nav>
        </details>
      )}

      <nav aria-label="Katalog kategorileri" className="store-filter-groups">
        <h2>Kategoriler</h2>
        <Link href={pageUrl({ ...base, grup: undefined, kategori: undefined })}
          aria-current={!category && !groupKey ? "page" : undefined}>
          <AppIcon name="grid" size={16} /> Tüm ürünler
        </Link>
        {orderedGroups.map(group => (
          <details key={group.key} open={activeGroup === group} data-active={activeGroup === group}>
            <summary>
              <AppIcon name={group.icon} size={16} />
              <span className="store-category-name">{group.title}</span>
            </summary>
            <div>
              <Link href={pageUrl({ ...base, grup: group.key, kategori: undefined })}
                aria-current={groupKey === group.key ? "page" : undefined}>
                <span>Tümü</span>
                <span className="store-count">{groupCounts.get(group.key) ?? 0}</span>
              </Link>
              {group.categories.map(cat => (
                <Link key={cat.id} href={pageUrl({ ...base, grup: undefined, kategori: cat.id })}
                  aria-current={category === cat.id ? "page" : undefined}>
                  <span className="store-category-name">{cat.name}</span>
                  <span className="store-count">{categoryCounts.get(cat.id) ?? 0}</span>
                </Link>
              ))}
            </div>
          </details>
        ))}
      </nav>
    </div>
  );

  return (
    <>
      <Navbar />
      <JsonLd data={breadcrumbs([{ name: "Ana Sayfa", path: "/" }, { name: "Ürünler", path: "/urunler" }, ...(hasFilters ? [{ name: heading, path: pageUrl(base) }] : [])])} />
      <main key={search} data-search-result={search ? total : undefined} id="main-content" className="store-container store-catalog-page min-h-svh pb-20">
        <nav aria-label="Sayfa yolu" className="store-catalog-breadcrumb text-xs text-muted">
          <Link href="/" className="hover:text-cyan-300">
            Ana Sayfa
          </Link>
          {" / "}
          <Link href="/urunler" className="hover:text-cyan-300">
            Ürünler
          </Link>
          {activeGroup && ` / ${activeGroup.title}`}
          {activeCategory && ` / ${activeCategory.name}`}
        </nav>

        <div className="store-catalog-layout">
          <details key={pageUrl(base)} className="store-catalog-mobile-filters">
            <summary><AppIcon name="filter" size={18} /> Filtreler</summary>
            {sidebar("catalog-search-mobile")}
          </details>
          <aside className="store-filter-sidebar" aria-label="Ürün filtreleri">{sidebar("catalog-search-desktop")}</aside>

          <div className="store-catalog-results">
            <div className="store-catalog-toolbar">
              <div className="store-catalog-summary">
                <h1>
                  {heading}
                  {search && <span className="text-muted"> · “{search}”</span>}
                </h1>
                <div className="store-catalog-meta">
                  <span>{total.toLocaleString("tr-TR")} ürün</span>
                  {hasFilters && (
                    <Link href="/urunler" className="store-catalog-clear">
                      <AppIcon name="close" size={14} /> Filtreleri temizle
                    </Link>
                  )}
                  {page === 1 && !search && (
                    <details className="store-catalog-guide">
                      <summary><AppIcon name="book" size={16} /> {content ? "Seçim rehberi" : "Ürünler hakkında"}</summary>
                      <p>{description}</p>
                      {content && <Link href={`/rehber/${content.guide}`}>{getArticle(content.guide)?.title ?? "Seçim ve kullanım rehberi"} →</Link>}
                    </details>
                  )}
                </div>
              </div>
              <Suspense>
                <SortSelect />
              </Suspense>
            </div>

            {/* Sonuç alanı - ekrana göre sabit minimum yükseklik: 1-2 ürün
                kalsa ya da hiç sonuç olmasa bile sayfa küçülmez, hiçbir şey kaymaz */}
            <div className="flex min-h-[55vh] flex-col lg:min-h-[calc(100svh-16rem)]">
              {products.length === 0 ? (
                <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
                  <span className="text-6xl"><AppIcon name="search" /></span>
                  <p className="text-lg font-semibold">
                    Aramanızla eşleşen ürün bulunamadı
                  </p>
                  <p className="max-w-sm text-sm text-muted">
                    Farklı bir kategori deneyin ya da filtreleri temizleyerek
                    tüm ürünlere göz atın.
                  </p>
                  <Link
                    href="/urunler"
                    className="mt-2 rounded-xl bg-gradient-to-r from-cyan-500 to-teal-500 px-6 py-3 text-sm font-semibold text-slate-950 transition-transform hover:scale-105"
                  >
                    Filtreleri Temizle
                  </Link>
                </div>
              ) : (
                <div className="store-catalog-products grid content-start">
                  {products.map((product, index) => (
                    <ProductCard key={product.id} product={product} headingLevel={2} eager={index < 3} />
                  ))}
                </div>
              )}
            </div>

            {/* Sayfalama */}
            {lastPage > 1 && (
              <nav aria-label="Katalog sayfaları" className="mt-10 flex flex-wrap items-center justify-center gap-3">
                {page > 1 ? (
                  <Link
                    href={pageUrl({ ...base, sayfa: page - 1 })}
                    className="glass rounded-xl px-5 py-2.5 text-sm font-medium transition-colors hover:border-cyan-400/40"
                  >
                    ← Önceki
                  </Link>
                ) : (
                  <span aria-disabled="true" className="glass rounded-xl px-5 py-2.5 text-sm text-muted">
                    ← Önceki
                  </span>
                )}

                <span className="px-3 text-sm text-muted">
                  {page} / {lastPage}
                </span>

                {page < lastPage ? (
                  <Link
                    href={pageUrl({ ...base, sayfa: page + 1 })}
                    className="glass rounded-xl px-5 py-2.5 text-sm font-medium transition-colors hover:border-cyan-400/40"
                  >
                    Sonraki →
                  </Link>
                ) : (
                  <span aria-disabled="true" className="glass rounded-xl px-5 py-2.5 text-sm text-muted">
                    Sonraki →
                  </span>
                )}
              </nav>
            )}
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
