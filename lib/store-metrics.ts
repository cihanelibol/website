import { PAYMENT_TEST_ID } from "./payment-test-product";
import { analyticsAllowed, trackEvent } from "./analytics";

export function measure(...events: string[]) {
  events = events.filter((event) => !event.endsWith(":" + PAYMENT_TEST_ID));
  if (!analyticsAllowed() || !events.length) return;
  void fetch("/api/olcum", {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Analytics-Consent": "granted" },
    body: JSON.stringify(events),
    keepalive: true,
    referrerPolicy: "no-referrer",
    credentials: "omit",
  }).catch(() => {});
}
function source() {
  if (!document.referrer) return "Doğrudan";
  try {
    const host = new URL(document.referrer).hostname;
    if (host === location.hostname) return "Doğrudan";
    if (/(^|\.)google\./.test(host)) return "Google";
    if (host.endsWith("instagram.com")) return "Instagram";
    if (host.endsWith("facebook.com")) return "Facebook";
  } catch {}
  return "Diğer";
}
type Session = { last: number; channel: string; seen: string[] };
const key = "gri-visit";
function countSteps(events: string[], start = false) {
  if (!analyticsAllowed()) return;
  try {
    const now = Date.now();
    let session: Session | null = JSON.parse(sessionStorage.getItem(key) ?? "null");
    const day = (time: number) => Math.floor((time + 10800000) / 86400000);
    if (!session || now - session.last > 1800000 || day(session.last) !== day(now)) {
      if (!start) return;
      session = { last: now, channel: source(), seen: [] };
      events.push("visit:" + session.channel);
    }
    const seen = new Set(session.seen);
    function once(event: string) {
      if (!seen.has(event)) {
        events.push(event);
        seen.add(event);
      }
    }
    for (const event of events.slice()) {
      const [kind, id] = event.split(":");
      if (kind === "view") once("detail:" + id);
      if (kind === "cart" && seen.has("detail:" + id)) once("added:" + id);
      if (kind === "sold" && seen.has("detail:" + id)) once("converted:" + id);
      if (kind === "sold") once("buyer:" + session.channel);
    }
    sessionStorage.setItem(key, JSON.stringify({ ...session, last: now, seen: [...seen] }));
  } catch {
    /* No session attribution when storage is blocked. */
  }
  measure(...events.filter((x) => !x.startsWith("sold:")));
}
export function cartStep(id: number) {
  if (id !== PAYMENT_TEST_ID) countSteps(["cart:" + id], true);
}
export function paidStep(orderId: string, items: { id: number }[]) {
  if (!analyticsAllowed() || items.some((i) => i.id === PAYMENT_TEST_ID)) return;
  try {
    const draft = JSON.parse(sessionStorage.getItem("ga_checkout_draft") ?? "null");
    if (draft?.resultUrl === "/sepet/sonuc?siparis=" + orderId) countSteps(items.map((i) => "sold:" + i.id));
  } catch {}
}
export function observeStore(path: string) {
  const id = path.match(/^\/urunler\/(\d+)\/?$/)?.[1];
  countSteps(id && Number(id) !== PAYMENT_TEST_ID ? ["view:" + id] : [], true);
  const seen = new WeakSet<Element>();
  const observer = new IntersectionObserver(
    (entries) => {
      const items = [];
      for (const entry of entries) {
        if (!entry.isIntersecting || entry.intersectionRatio < 0.25) continue;
        observer.unobserve(entry.target);
        const id = entry.target.getAttribute("data-list-item");
        if (id) items.push({ item_id: id });
      }
      for (let i = 0; i < items.length; i += 60) {
        const batch = items.slice(i, i + 60);
        measure(...batch.map((x) => "show:" + x.item_id));
        trackEvent("view_item_list", { items: batch });
      }
    },
    { threshold: 0.25 },
  );
  function scan() {
    document.querySelectorAll("[data-list-item],[data-search-result]").forEach((el) => {
      if (seen.has(el)) return;
      seen.add(el);
      if (el.hasAttribute("data-search-result"))
        measure(el.getAttribute("data-search-result") === "0" ? "empty" : "search");
      else observer.observe(el);
    });
  }
  const changes = new MutationObserver(scan);
  changes.observe(document.body, { childList: true, subtree: true });
  scan();
  return () => {
    changes.disconnect();
    observer.disconnect();
  };
}
