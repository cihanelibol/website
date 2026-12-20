import { Stat } from "../Widgets";
import { requireAdmin } from "@/lib/auth";
import { getAllOrders } from "@/lib/orders";
import { daysBack, sales } from "@/lib/retail";
import { formatPrice } from "@/lib/product-display";
import { period, counters, Range, Ranking, type Query } from "../reports";
export default async function Visitors({ searchParams }: Query) {
  await requireAdmin();
  const days = daysBack(period((await searchParams).gun));
  const [{ traffic: t, offline, since }, orders] = await Promise.all([counters(days), getAllOrders()]);
  const report = sales(orders, days);
  function group(key: string): [string, number][] {
    return Object.entries(t)
      .filter(([k]) => k.startsWith(key + ":"))
      .map(([k, n]) => [k.slice(key.length + 1), n]);
  }
  const channels = group("visit"),
    visits = channels.reduce((sum, x) => sum + x[1], 0);
  return (
    <>
      <Range days={days.length} title="Ziyaretçiler" />
      <p className="note mt-2">
        {offline
          ? "Ziyaret verisi alınamadı."
          : since
            ? "Dönemde ilk ölçüm " +
              since +
              " · Yalnızca izin verenler. Sekmede gün değişimi veya 30 dakika hareketsizlik yeni ziyaret başlatır."
            : "Bu dönemde henüz izinli ölçüm yok."}
      </p>
      <div className="metrics">
        <Stat label="Ziyaret" value={since ? visits : "—"} detail="İzinli oturumlar" icon="eye" />
        <Stat
          label="Ürün aramaları"
          value={since ? (t.search || 0) + (t.empty || 0) : "—"}
          detail={since ? (t.empty || 0) + " sonuçsuz arama" : "Ölçüm bekleniyor"}
          icon="search"
        />
        <Stat
          label="Tekrar alışveriş yapanlar"
          value={report.repeat}
          detail={report.members + " alıcı üye içinde"}
          icon="users"
        />
      </div>
      <div className="split visitors">
        <div>
          <Ranking title="Ziyaretçilerin şehirleri" items={group("city")} />
          <p className="note">
            Ziyaretçinin yaklaşık konumu. Şehir bilgisi gelmeyen bağlantılar “Bilinmiyor” olarak sayılır.
          </p>
        </div>
        <section>
          <h3 className="section-title">Teslimat şehirleri</h3>
          {[...report.cities]
            .sort((a, b) => b[1].count - a[1].count)
            .slice(0, 10)
            .map(([city, x]) => (
              <div className="line" key={city}>
                <span className="flex-1">{city}</span>
                {x.count} sipariş<strong>{formatPrice(x.total)}</strong>
              </div>
            ))}
          <p className="note">Tüm ödenen siparişler. Ziyaret ölçüm izninden bağımsızdır.</p>
        </section>
        <section>
          <h3 className="section-title">Kaynağa göre satın alma</h3>
          {channels
            .sort((a, b) => b[1] - a[1])
            .map(([name, n]) => (
              <div className="line" key={name}>
                <span className="flex-1">{name}</span>
                {t["buyer:" + name] || 0} / {n} ziyaret{" "}
                <strong>%{((100 * (t["buyer:" + name] || 0)) / n).toFixed(1)}</strong>
              </div>
            ))}
          <p className="note">
            Aynı izinli ziyarette ödeme onayına dönenler. Kaynağı bildirilmeyenler doğrudan sayılır.
          </p>
        </section>
        <Ranking title="Cihazlar" items={group("device")} />
        <Ranking
          title="En yoğun saatler · İstanbul"
          items={group("hour").map(([hour, count]) => [hour + ".00", count])}
        />
      </div>
    </>
  );
}
