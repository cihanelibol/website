import type { EtProduct } from "./easytrade";
export const PAYMENT_TEST_ENABLED = true;
export const PAYMENT_TEST_ID = 9007199254740991;
export const PAYMENT_TEST_PRODUCT: EtProduct = {
  id: PAYMENT_TEST_ID, name: "Ödeme Test Ürünü", sku: "GA-PAYMENT-TEST",
  barcode: null, description: "Ödeme altyapısını test etmek için geçici üründür. Fiziksel gönderim yapılmaz.",
  stock_quantity: 1, price_with_tax: 1, currency: { value: "TRY", label: "Türk Lirası" },
  unit: { value: "piece", label: "Adet" }, categories: [], images: [], has_variations: false,
};
export function isPaymentTestCart(items: { id: number; qty: number }[]) {
  return items.length === 1 && items[0].id === PAYMENT_TEST_ID && items[0].qty === 1;
}
