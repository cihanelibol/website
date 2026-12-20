"use server";
import { petIndex, syncPetBatch } from "@/lib/teleskop-store";
import { origin } from "@/lib/teleskop";

import { redirect } from "next/navigation";
import { requireFreshAdmin } from "@/lib/auth";
import { guardRate } from "@/lib/security";
import { getProduct } from "@/lib/easytrade";
import { automatic, secureUrl } from "@/lib/market";
import { checkListing, listings, record } from "@/lib/market-store";
export async function saveQuote(form: FormData) {
  const admin = await requireFreshAdmin();
  const id = Number(form.get("id")),
    url = secureUrl(String(form.get("url")));
  let status = "hata";
  try {
    await guardRate("market", 15, 60, admin.id);
    if (!Number.isSafeInteger(id) || id < 1 || !url) throw Error();
    const p = await getProduct(id);
    if (!p?.barcode || p.id !== id) throw Error();
    if (form.get("mode") === "track") {
      if (!automatic(url.href)) throw Error();
      const existing = (await listings()).find((x) => x.id === id && x.url === url.href);
      status = (await checkListing(existing ?? { id, barcode: p.barcode, url: url.href, history: [] }, p))
        ? "ok"
        : "belirsiz";
    } else if (form.get("mode") === "check") {
      let row = (await listings()).find((x) => x.id === id && x.url === url.href);
      if (!row && url.origin === origin && (await petIndex()).items[url.href]?.barcode === p.barcode)
        row = { id, barcode: p.barcode, url: url.href, history: [] };
      if (!row) throw Error();
      status = (await checkListing(row, p)) ? "ok" : "belirsiz";
    } else {
      const price = Number(form.get("price")),
        shipping = form.get("shipping") ? Number(form.get("shipping")) : undefined;
      if (
        !(price > 0 && price < 10000000) ||
        (shipping !== undefined && !(shipping >= 0 && shipping < 100000)) ||
        form.get("barcode") !== p.barcode
      )
        throw Error();
      await record(
        { id, url: url.href, barcode: p.barcode, history: [] },
        {
          price,
          shipping,
          at: Date.now(),
          own: p.price_with_tax,
          manual: true,
          stock: form.get("stock") === "on",
        },
      );
      status = "ok";
    }
  } catch {}
  redirect("/admin/rakipler?id=" + id + "&durum=" + status);
}

export async function runCatalogBatch() {
  const admin = await requireFreshAdmin();
  await guardRate("market-catalog", 8, 60, admin.id);
  return syncPetBatch();
}
