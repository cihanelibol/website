import { expect, it, vi } from "vitest";
import { createElement } from "react";
import { renderToReadableStream, renderToStaticMarkup } from "react-dom/server";
import Catalog from "@/app/admin/rakipler/Catalog";
import ProductDetailPage from "@/app/urunler/[id]/page";
import { emptyIndex } from "@/lib/teleskop";
import { PAYMENT_TEST_PRODUCT } from "@/lib/payment-test-product";
import { getCatalogProducts } from "@/lib/catalog-data";
import { getAdminUser } from "@/lib/auth";

vi.mock("@/app/admin/rakipler/SyncPet", () => ({ default: () => null }));
vi.mock("@/lib/catalog-data", () => ({ getCatalogProducts: vi.fn() }));
vi.mock("@/lib/auth", () => ({ getAdminUser: vi.fn() }));
vi.mock("@/components/Navbar", () => ({ default: () => null }));
vi.mock("@/components/Footer", () => ({ default: () => null }));
vi.mock("@/components/cart/AddToCartButton", () => ({ AddToCartDetail: () => null }));
vi.mock("@/components/ReviewForm", () => ({ default: () => null }));

const photo = "https://example.test/product.webp";
const product = {
  ...PAYMENT_TEST_PRODUCT, id: 42, name: "Balık yemi",
  images: [{ id: 1, url: photo, is_primary: true, sort_order: 0 }],
};

it("shows the product photo in the comparison list and selected product header", () => {
  const html = renderToStaticMarkup(createElement(Catalog, {
    all: [], catalog: new Map([[product.id, product]]), index: emptyIndex(), q: {},
  }));
  expect(html.split(`src="${photo}"`)).toHaveLength(3);
  expect(html).toContain('href="/admin/rakipler?id=42"');
});

it("links only administrators from the storefront to the matching market analysis", async () => {
  vi.mocked(getCatalogProducts).mockResolvedValue([product]);
  const render = async () => {
    const page = await ProductDetailPage({ params: Promise.resolve({ id: "42" }) });
    return new Response(await renderToReadableStream(page)).text();
  };
  expect(await render()).not.toContain("/admin/rakipler");
  vi.mocked(getAdminUser).mockResolvedValueOnce({ role: "admin" } as NonNullable<Awaited<ReturnType<typeof getAdminUser>>>);
  expect(await render()).toContain('href="/admin/rakipler?id=42"');
});
