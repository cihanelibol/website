import { Stat } from "../Widgets";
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
  const rows = productRows(report, traffic, catalog ?? []);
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
      <div className="metrics">
        <Stat
          icon="eye"
          label="Ürün tıklamaları"
          value={since ? rows.reduce((s, r) => s + r.clicks, 0) : "—"}
          detail="Listelerden gelen"
        />
        <Stat
          icon="basket"
          label="Satılan ürünler"
          value={rows.reduce((s, r) => s + r.qty, 0)}
          detail={report.count + " sipariş"}
        />
        <Stat
          icon="light"
          label="İncelenecek ürünler"
          value={rows.filter((r) => r.advice).length}
          detail="Stok ve satış önerileri"
        />
      </div>
      <Products
        key={days.length + ":" + query.id}
        days={days.length}
        selected={Number(query.id) || 0}
        measured={!!since}
        rows={rows}
      />
    </>
  );
}
