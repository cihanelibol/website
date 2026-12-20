import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth";
import { getAllOrders } from "@/lib/orders";
import { accepted } from "@/lib/retail";
import OrdersBoard from "../OrdersBoard";
import Live from "../Live";
export default async function Orders() {
  await requireAdmin();
  const orders = await getAllOrders();
  return (
    <>
      <Live ids={orders.filter(accepted).map((o) => o.id)} />
      <Suspense>
        <OrdersBoard orders={orders} />
      </Suspense>
    </>
  );
}
