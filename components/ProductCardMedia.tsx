"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import type { EtProduct } from "@/lib/easytrade";
import { primaryImage } from "@/lib/product-display";
import { productVisual } from "./home/product-visual";
import ProductImagePlaceholder from "./ProductImagePlaceholder";
import AppIcon from "./AppIcon";

const FAVORITES_KEY = "ga_favorite_products";
const FAVORITES_EVENT = "ga:favorites-change";
let favoritesMemory = "[]";
let memoryOnly = false;
function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(FAVORITES_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(FAVORITES_EVENT, onChange);
  };
}
function snapshot() {
  if (memoryOnly) return favoritesMemory;
  try { return localStorage.getItem(FAVORITES_KEY) ?? "[]"; } catch { return favoritesMemory; }
}
function serverSnapshot() { return "[]"; }
function parseFavorites(raw: string): number[] {
  try {
    const values: unknown = JSON.parse(raw);
    return Array.isArray(values) ? values.filter((value): value is number => Number.isSafeInteger(value)) : [];
  } catch { return []; }
}

export default function ProductCardMedia({ product, eager }: { product: EtProduct; eager: boolean }) {
  const loading = eager ? "eager" : "lazy";
  const raw = useSyncExternalStore(subscribe, snapshot, serverSnapshot);
  const favorite = parseFavorites(raw).includes(product.id);
  const [imageFailed, setImageFailed] = useState(false);
  const image = primaryImage(product);

  const representative = (!image || imageFailed) && productVisual(product);
  function toggleFavorite() {
    const current = parseFavorites(snapshot());
    favoritesMemory = JSON.stringify(current.includes(product.id) ? current.filter((id) => id !== product.id) : [...current, product.id]);
    try { localStorage.setItem(FAVORITES_KEY, favoritesMemory); } catch { memoryOnly = true; }
    window.dispatchEvent(new Event(FAVORITES_EVENT));
  }

  return (
    <>
      <Link href={`/urunler/${product.id}`} className="store-product-image" aria-label={product.name}>
        {image && !imageFailed ? (
          <Image src={image} alt={product.name} fill loading={loading} unoptimized onError={() => setImageFailed(true)} />
        ) : representative ? (
          <>
            <Image src={`/images/home-v2/${representative}.webp`} alt="" fill loading={loading} sizes="(max-width: 640px) 50vw, 320px" />
            <span className="store-representative">Temsili görsel</span>
          </>
        ) : <ProductImagePlaceholder />}
      </Link>
      <button
        type="button"
        className="store-favorite"
        aria-label={`${product.name}: ${favorite ? "Favorilerden çıkar" : "Favorilere ekle"}`}
        aria-pressed={favorite}
        onClick={toggleFavorite}
      >
        <AppIcon name="heart" size={20} fill={favorite ? "currentColor" : "none"} />
      </button>
    </>
  );
}
