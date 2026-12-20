import Link from "next/link";
import { getOrdersByUser } from "@/lib/orders";
import { canRemind } from "@/lib/order-types";
import { orderTrackingPath } from "@/lib/order-access";

export default async function OrderReminders({ uid }: { uid: string }) {
  const orders = await getOrdersByUser(uid).catch(() => []);
  return orders
    .filter((o) => o.reminderAt && canRemind(o))
    .map((o) => (
      <aside key={o.id} className="glass mb-5 rounded-xl p-5" role="status">
        <strong>Ödemesi tamamlanmamış ürünleriniz var</strong>
        <p className="my-2 text-sm">{o.items.map((i) => i.qty + " × " + i.name).join(" · ")}</p>
        <Link className="underline" href={orderTrackingPath(o.id)}>
          Siparişi ve ödeme durumunu incele →
        </Link>
      </aside>
    ));
}
