import { requireAdmin } from "@/lib/auth";
import { getAllOrders } from "@/lib/orders";
import { getAllProducts } from "@/lib/easytrade";
import { daysBack, sales, productRows } from "@/lib/retail";
import { period, counters, Range, type Query } from "../reports";
import Products from "./Products";
export default async function Analysis({ searchParams }: Query) {
  await requireAdmin();
  const query = await searchParams,
    days = daysBack(period(query.gun));
  const [{ traffic, offline, since }, orders, catalog] = await Promise.all([
    counters(days),
    getAllOrders(),
    getAllProducts().catch(() => null),
  ]);
  const report = sales(orders, days);
  return (
    <>
      <Range days={days.length} title="Ürün analizi" />
      <p className="note mt-2">
        {offline
          ? "Ölçümler alınamadı."
          : since
            ? "İzinli etkileşimler · Dönemde ilk kayıt " + since
            : "Bu dönemde henüz izinli etkileşim yok."}{" "}
        Satışlar ödenen siparişlerden, kargo hariç.
      </p>
      {!catalog && <p className="text-amber-400">Katalog alınamadı. Stok ve güncel fiyat gösterilemiyor.</p>}
      <Products
        key={days.length + ":" + query.id}
        days={days.length}
        selected={Number(query.id) || 0}
        measured={!!since}
        rows={productRows(report, traffic, catalog ?? [])}
      />
    </>
  );
}
