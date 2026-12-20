import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";

import { CartProvider } from "@/components/cart/CartProvider";
import StoreContactBar from "@/components/StoreContactBar";
import AnalyticsConsent from "@/components/AnalyticsConsent";
import { SITE_URL } from "@/lib/site";
import "./globals.css";
import "./storefront.css";

// CSP nonces are request-specific; never serve a cached HTML nonce.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "Gri Akvaryum | Eminönü Akvaryum Mağazası ve Balık Galerisi",
  description:
    "Eminönü Gri Akvaryum mağazasında akvaryum, süs balığı, yem ve ekipmanları keşfedin. Güncel ürünler, bakım rehberleri ve mağazadan seçim desteği.",
  keywords: [
    "akvaryum",
    "süs balığı",
    "petshop",
    "balık yemi",
    "akvaryum ekipmanları",
  ],
};

export const viewport: Viewport = {
  themeColor: "#031d3a",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  return (
    <html
      lang="tr"
      data-theme="light"
      data-scroll-behavior="smooth"
      suppressHydrationWarning
      className="h-full antialiased"
    >
      {/* Extensions can attach attributes such as cz-shortcut-listen before hydration. */}
      <body className="min-h-full flex flex-col" suppressHydrationWarning>
        <StoreContactBar />
        <CartProvider>{children}</CartProvider>
        <AnalyticsConsent nonce={nonce} />
      </body>
    </html>
  );
}
