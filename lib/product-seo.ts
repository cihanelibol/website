import type { EtProduct } from "./easytrade";
import { formatPrice } from "./product-display";

/** Use only catalogue facts; never infer specifications from a product category. */
export function productDescription(product: EtProduct): string {
  if (product.description?.trim()) return product.description.trim();
  const category = product.categories.at(-1)?.name;
  return [
    product.name.trim() + ".",
    category ? `Kategori: ${category}.` : "",
    product.sku ? `Ürün kodu: ${product.sku}.` : "",
    product.unit.label ? `Satış birimi: ${product.unit.label}.` : "",
    "Ölçü, içerik ve uyumluluk bilgileri için ürün koduyla Gri Akvaryum mağazasından bilgi alabilirsiniz.",
  ].filter(Boolean).join(" ");
}

/** GTIN-8/12/13/14, including the GS1 check digit. Preserve leading zeroes. */
export function validatedGtin(barcode: string | null): string | undefined {
  const value = barcode?.trim();
  if (!value || !/^(?:\d{8}|\d{12}|\d{13}|\d{14})$/.test(value) || /^0+$/.test(value)) return;
  const digits = [...value].map(Number);
  const check = digits.pop()!;
  const sum = digits.reverse().reduce((total, digit, index) => total + digit * (index % 2 === 0 ? 3 : 1), 0);
  return (10 - sum % 10) % 10 === check ? value : undefined;
}

const UNITS = new Set(["ml", "lt", "l", "gr", "g", "kg", "mg", "cm", "mm", "m", "w", "v", "adet", "x"]);

/** Catalogue names typed all lowercase ("sera axolotl wafers") get word capitals for titles; others stay as entered. */
export function displayProductName(name: string): string {
  const trimmed = name.trim();
  if (trimmed !== trimmed.toLocaleLowerCase("tr-TR")) return trimmed;
  return trimmed.replace(/(^|[\s(/-])(\p{Ll}[\p{L}\d]*)/gu, (whole, sep: string, word: string) =>
    UNITS.has(word) ? whole : sep + word[0].toLocaleUpperCase("tr-TR") + word.slice(1));
}

const META_MAX = 160;

/**
 * Search-result snippet: a short lead (editorial summary or catalogue text) followed by verified
 * commerce facts — current price, stock and the published dispatch terms. Never invents specs.
 */
export function productMetaDescription(product: EtProduct, lead?: string): string {
  const inStock = product.stock_quantity > 0;
  const priced = !product.has_variations && Number.isFinite(product.price_with_tax) && product.price_with_tax > 0;
  const facts = [
    priced ? `${formatPrice(product.price_with_tax)}${inStock ? ", stokta" : ""}.` : inStock ? "Stokta." : "",
    inStock ? "15.00'e kadar siparişte aynı gün kargo, Eminönü mağazadan teslim." : "Şu an stokta yok; temin için Gri Akvaryum'a sorun.",
  ].filter(Boolean).join(" ");
  const room = META_MAX - facts.length - 1;
  let text = (lead?.trim() || product.description?.trim() || displayProductName(product.name)).replace(/\s+/g, " ");
  if (text.length > room) {
    const cut = text.slice(0, Math.max(0, room - 1));
    text = cut.slice(0, cut.lastIndexOf(" ") > 40 ? cut.lastIndexOf(" ") : cut.length).replace(/[,;:.\s]+$/, "") + "…";
  } else if (!/[.!?…]$/.test(text)) text += ".";
  return `${text} ${facts}`;
}
