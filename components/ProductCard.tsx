import ProductCardMedia from "./ProductCardMedia";
import Link from "next/link";
import { AddToCartButton } from "./cart/AddToCartButton";
import ProductQuickView from "./ProductQuickView";
import type { EtProduct } from "@/lib/easytrade";
import { displayProductName, formatPrice, primaryImage } from "@/lib/product-display";
import { BRANDS, productMatchesBrand } from "@/lib/catalog";
import { cardDiscount } from "@/lib/card-discount";

export default function ProductCard({ product, headingLevel = 3, eager = false }: {
  product: EtProduct;
  headingLevel?: 2 | 3;
  eager?: boolean;
}) {
  const Heading = headingLevel === 2 ? "h2" : "h3";
  const image = primaryImage(product);
  const inStock = product.stock_quantity > 0;
  const discount = cardDiscount(product.id, product.price_with_tax);
  const brand =
    BRANDS.find((b) => productMatchesBrand(product, b))?.label ??
    product.categories[0]?.name ??
    "Gri Akvaryum";
  return (
    <article data-list-item={product.id} className="store-product" data-has-image={Boolean(image)}>
      <div className="store-product-media">
        <ProductCardMedia product={product} eager={eager} />
        {!inStock ? (
          <span className="store-stock store-stock-out">Stokta yok</span>
        ) : (
          product.stock_quantity <= 5 && (
            <span className="store-stock">
              Son {product.stock_quantity} ürün
            </span>
          )
        )}
        <ProductQuickView product={product} />
      </div>
      <div className="store-product-body">
        <div className="store-card-meta">
          <p className="store-product-category">{brand}</p>
          {discount?.preview && <span>Örnek indirim</span>}
        </div>
        <Link href={`/urunler/${product.id}`}>
          <Heading>{displayProductName(product.name)}</Heading>
        </Link>
        <div className="store-product-buy">
          {discount && (
            <div className="store-discount">
              <del aria-label={`Önceki fiyat ${formatPrice(discount.previous, 2)}`}>{formatPrice(discount.previous, 2)}</del>
              <span>%{discount.percent}</span>
              <strong>{formatPrice(discount.saving, 2)} indirim</strong>
            </div>
          )}
          <div>
            <div className="store-price">
              {formatPrice(product.price_with_tax, 2)}
            </div>
            <div className="store-tax">KDV dahil · {product.unit.label}</div>
          </div>
          <AddToCartButton product={product} card />
        </div>
      </div>
    </article>
  );
}
