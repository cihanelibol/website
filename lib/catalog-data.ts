import "server-only";
import { PAYMENT_TEST_ENABLED, PAYMENT_TEST_PRODUCT } from "./payment-test-product";
import { cache } from "react";
import { getAllProducts, getCategories } from "./easytrade";

// Request-scoped reuse only: fresh checkout reads still bypass this layer.
export const getCatalogProducts = cache(async () => {
  const products = await getAllProducts();
  if (products.some(p => p.id === PAYMENT_TEST_PRODUCT.id)) throw new Error("Reserved product ID collision");
  return PAYMENT_TEST_ENABLED ? [PAYMENT_TEST_PRODUCT, ...products] : products;
});
export const getCatalogCategories = cache(() => getCategories());
