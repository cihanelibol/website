import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

/**
 * Filter variants that `catalogNoindex` (lib/catalog-seo.ts) already marks noindex. Every catalogue
 * link carries the current filters, so these multiply into thousands of URLs that used crawl budget
 * Google never spent on real product pages. Keep in step with catalogNoindex and catalogUrl's
 * parameter order (grup, kategori, marka, q, stok, sirala, sayfa).
 */
export const CRAWL_DISALLOW = [
  "/*?q=", "/*&q=",          // site search
  "/*stok=",                 // stock toggle: stok=0 is noindex, stok=1 is the default and never in canonical URLs
  "/*sirala=",               // price sorting
  "/kategori/*marka=",       // brand inside a category landing page
  "/urunler?*marka=",        // brand combined with a category or group
  "/api/",                   // endpoints (search, assistant, auth, payments): nothing to index, real CPU per hit
  "/admin", "/hesap",        // signed-in areas; they only redirect to the noindex login page
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: CRAWL_DISALLOW,
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
