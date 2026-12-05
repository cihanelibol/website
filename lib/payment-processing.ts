import "server-only";
import { metric } from "@vercel/functions";
import { dispatchOrderNotifications } from "./order-outbox";
import { retrieveIyzicoCheckout } from "./payments";
import { getPaymentOrderId, markPaymentUncertain, settleIyzicoPayment } from "./orders";
import { forwardOrder } from "./order-forward";
import { audit } from "./security";

/** Shared by callback and authenticated rechecks. Settlement claims forwarding atomically. */
export async function processPaymentToken(token: string) {
  const orderId = await getPaymentOrderId(token);
  if (!orderId) return;
  const started = performance.now();
  try {
    const outcome = await settleIyzicoPayment(token, await retrieveIyzicoCheckout(token));
    if (outcome?.result === "paid" && outcome.payload) await forwardOrder(outcome.orderId, outcome.payload);
    if (outcome?.result === "paid" && !outcome.payload) await dispatchOrderNotifications(outcome.orderId, 2).catch(() => undefined);
    metric("payment.check", 1, { outcome: outcome?.result ?? "unknown" });
    await audit(`payment.${outcome?.result ?? "unknown"}`, undefined, orderId);
    return outcome;
  } catch {
    metric("payment.check", 1, { outcome: "error" });
    await markPaymentUncertain(orderId);
    await audit("payment.check_required", undefined, orderId, "error");
    return { orderId, result: "mismatch" as const };
  } finally { metric("payment.check_duration_ms", performance.now() - started); }
}
