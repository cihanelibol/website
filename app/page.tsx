import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import AppIcon from "@/components/AppIcon";
import SupportChat from "@/components/SupportChat";
import StorefrontHero from "@/components/StorefrontHero";
import StoreVisitDrawer from "@/components/StoreVisitDrawer";
import CloudBrandMarquee from "@/components/CloudBrandMarquee";
import ProductShelf from "@/components/ProductShelf";
import { homeShelves, bestSellerIds } from "@/lib/home-shelves";
import ProductCard from "@/components/ProductCard";
import { getCategories, getAllProducts } from "@/lib/easytrade";
import { buildCategoryGroups } from "@/lib/catalog";
import { CONTACT } from "@/lib/site";
import { pageMetadata, storeSchema, websiteSchema } from "@/lib/seo";
import JsonLd from "@/components/JsonLd";

export const metadata = pageMetadata(
  "Gri Akvaryum | Eminönü Akvaryum Mağazası ve Balık Galerisi",
  "Eminönü, Fatih'te akvaryum balıkları, yemler, filtreler ve ekipmanlar. Güncel ürünleri keşfedin, bakım rehberlerini okuyun ve mağazamızdan seçim desteği alın.",
  "/",
);

const trust = [
  {
    title: "Güvenli teslimat",
    text: "Siparişinizi özenle paketliyoruz.",
    link: { href: "/sozlesme/mesafeli-satis", label: "Teslimat koşulları" },
    icon: <><path d="M3 5h11v12H3zM14 9h4l3 4v4h-7" /><circle cx="7" cy="18" r="2" /><circle cx="17" cy="18" r="2" /></>,
  },
  {
    title: "Uzman desteği",
    text: "Kurulum ve bakım için bize danışın.",
    link: { href: CONTACT.whatsappHref, label: "WhatsApp'tan sorun", external: true },
    icon: <><path d="M4 13v-1a8 8 0 0 1 16 0v1M20 17v1a3 3 0 0 1-3 3h-5" /><rect x="3" y="11" width="4" height="7" rx="2" /><rect x="17" y="11" width="4" height="7" rx="2" /></>,
  },
  {
    title: "Güncel stok",
    text: "Mağazadaki stokları anlık görün.",
    link: { href: "/urunler", label: "Stoktakileri gör" },
    icon: <><path d="m12 3 9 5v9l-9 5-9-5V8l9-5ZM3 8l9 5 9-5M12 13v9M7.5 5.5l9 5" /></>,
  },
];

export default async function Home() {
  const [catalog, categoryResult, ranking] = await Promise.allSettled([
    getAllProducts(),
    getCategories(),
    bestSellerIds(),
  ]);
  const categories =
    categoryResult.status === "fulfilled" ? categoryResult.value : [];
  const shelves = homeShelves(
    catalog.status === "fulfilled" ? catalog.value : [],
    ranking.status === "fulfilled" ? ranking.value : [],
  );
  const groups = buildCategoryGroups(categories);
  const topCategories = ["baliklar-canlilar", "akvaryumlar", "yemler", "filtreler", "motorlar-hava", "su-bakimi", "isitma-aydinlatma", "aksesuar-temizlik"]
    .flatMap((key) => groups.filter((group) => group.key === key));
  return (
    <>
      <Navbar />
      <JsonLd data={[websiteSchema, storeSchema]} />
      <main id="main-content" className="store-home">
        <h1 className="sr-only">Eminönü’nde akvaryum, balık ve ekipman mağazası</h1>
        <div className="store-container store-intro">
          <nav
            id="kategoriler"
            className="store-categories"
            aria-label="Ürün kategorileri"
          >
            <div className="store-category-heading">
              <h2>Kategoriler</h2>
              <StoreVisitDrawer />
            </div>
            {topCategories.map((c) => (
              <Link key={c.key} href={`/kategori/${c.key}`}>
                <AppIcon name={c.icon} size={18} />
                <strong>{c.key === "su-bakimi" ? "Su bakımı" : c.key === "aksesuar-temizlik" ? "Aksesuarlar" : c.title}</strong>
                <span aria-hidden="true">›</span>
              </Link>
            ))}
            {topCategories.length === 0 && (
              <Link href="/urunler">
                <strong>Ürün kategorilerini keşfedin</strong>
                <span aria-hidden="true">›</span>
              </Link>
            )}
            <Link href="/rehber#tuzlu-su">
              <AppIcon name="coral" size={18} />
              <strong>Deniz &amp; Resif</strong>
              <span aria-hidden="true">›</span>
            </Link>
            <Link className="store-all-categories" href="/urunler">
              Tüm kategoriler
              {categories.length > 0 ? ` (${categories.length})` : ""}{" "}
              <span aria-hidden="true">→</span>
            </Link>
          </nav>
          <StorefrontHero />
        </div>
        <section
          id="hakkimizda"
          className="store-trust"
          aria-label="Alışveriş güvencesi"
        >
          <div className="store-container">
            {trust.map(({ title, text, icon, link }) => (
              <div key={title} className="store-trust-item">
                <span className="store-trust-icon" aria-hidden="true">
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    {icon}
                  </svg>
                </span>
                <div className="store-trust-body">
                  <h2>{title}</h2>
                  <p>{text}</p>
                  {"external" in link ? (
                    <a className="store-trust-link" href={link.href} target="_blank" rel="noopener noreferrer">
                      {link.label} <span aria-hidden="true">→</span>
                    </a>
                  ) : (
                    <Link className="store-trust-link" href={link.href}>
                      {link.label} <span aria-hidden="true">→</span>
                    </Link>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
        <CloudBrandMarquee />
        <div className="store-container store-featured">
          {shelves.length ? shelves.map(shelf => (
            <ProductShelf key={shelf.key} id={shelf.key} title={shelf.title} href={shelf.href}>
              {shelf.products.map(product => <ProductCard key={product.id} product={product} />)}
            </ProductShelf>
          )) : (
            <div className="store-empty">
              <h3>Ürünler şu anda yüklenemiyor</h3>
              <p>
                Kataloğu yeniden açabilir veya ürün bilgisi için bize
                ulaşabilirsiniz.
              </p>
              <Link className="store-button" href="/urunler">
                Kataloğu aç
              </Link>
            </div>
          )}
        </div>
        <section className="store-container store-support-wrap" aria-labelledby="store-support-title">
          <div className="store-support">
            <span className="store-support-bubbles" aria-hidden="true">
              <i /><i /><i /><i /><i /><i /><i />
            </span>
            <div className="store-support-copy">
              <h2 id="store-support-title">Akvaryumunuz için bir uzmana danışın.</h2>
              <p>
                Balık seçimi, akvaryum kurulumu veya su değerleri hakkında
                sorularınızı birlikte yanıtlayalım.
              </p>
              <div className="store-actions">
                <a
                  href={CONTACT.whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="store-button store-button-green"
                >
                  <AppIcon name="message" size={18} />
                  WhatsApp&apos;tan yazın
                </a>
                <a
                  href={CONTACT.phoneHref}
                  className="store-button store-button-outline"
                >
                  <AppIcon name="phone" size={17} />
                  Bizi arayın
                </a>
              </div>
            </div>
            <div className="store-guide-links">
              <h3><AppIcon name="book" size={18} /> Akvaryum rehberi</h3>
              {[
                ["haftalik-bakim-rutini", "Akvaryum nasıl temizlenir?"],
                ["ilk-baliklar", "İlk akvaryuma balık nasıl eklenir?"],
                ["su-parametreleri", "Su değerleri nasıl ayarlanır?"],
              ].map(([slug, title]) => (
                <Link key={slug} href={`/rehber/${slug}`}>
                  <span>{title}</span>
                  <span className="store-guide-arrow" aria-hidden="true">↗</span>
                </Link>
              ))}
            </div>
          </div>
        </section>
      </main>
      <Footer />
      <SupportChat />
    </>
  );
}
