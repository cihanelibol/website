import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth";
import { getAllOrders } from "@/lib/orders";
import { Stat } from "../Widgets";
import { orderGroup } from "../order-groups";
import { accepted, dayKey, isTest } from "@/lib/retail";
import OrdersBoard from "../OrdersBoard";
import Live from "../Live";
export default async function Orders() {
  await requireAdmin();
  const orders = await getAllOrders();
  const today = dayKey();
  const recent = orders.filter((o) => accepted(o) && dayKey(o.createdAt) === today);
  const queue = orders.filter((o) => !isTest(o)).map(orderGroup);
  return (
    <>
      {" "}
      <div className="metrics">
        <Stat label="Bugün gelen" value={recent.length} detail="Sipariş" icon="basket" />
        <Stat
          label="Hazırlanacak"
          value={queue.filter((g) => g === "hazirlanacak").length}
          detail="Ödemesi alındı"
          icon="package"
        />
        <Stat
          label="Kargoda"
          value={queue.filter((g) => g === "kargoda").length}
          detail="Teslimat bekliyor"
          icon="truck"
        />
      </div>
      <div className="panel orders">
        <Live ids={orders.filter(accepted).map((o) => o.id)} />
        <Suspense>
          <OrdersBoard orders={orders} />
        </Suspense>
      </div>
    </>
  );
}
