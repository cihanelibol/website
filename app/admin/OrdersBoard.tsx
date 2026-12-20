"use client";

import AppIcon from "@/components/AppIcon";
import { useMemo, useState, useSyncExternalStore } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { OrderRecord } from "@/lib/order-types";
import { isTest, accepted, dayKey } from "@/lib/retail";
import { formatPrice } from "@/lib/product-display";
import OrderCard from "./OrderCard";
import { GROUP_HINTS, GROUP_LABELS, orderGroup, type OrderGroup } from "./order-groups";

type Filter = "test" | "bugun" | "islem" | OrderGroup | "tumu";

// "İşlem bekleyen" = sizin bir şey yapmanız gereken siparişler.
const ACTION_GROUPS: OrderGroup[] = ["kontrol", "tahsilat", "hazirlanacak"];
const FILTERS: Filter[] = [
  "islem",
  "bugun",
  "test",
  "kontrol",
  "tahsilat",
  "hazirlanacak",
  "kargoda",
  "tamamlandi",
  "kart-bekliyor",
  "iptal",
  "tumu",
];
const FILTER_LABELS: Record<Filter, string> = {
  ...GROUP_LABELS,
  tahsilat: "Tahsilat bekleyen",
  test: "Test",
  bugun: "Bugün gelen",
  islem: "İşlem bekleyen",
  tumu: "Tümü",
};

const readKey = "admin-read-orders";
function subscribe(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(readKey, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(readKey, callback);
  };
}
function snapshot() {
  try {
    return localStorage.getItem(readKey) || "";
  } catch {
    return "";
  }
}
function markRead(id: string) {
  try {
    localStorage.setItem(readKey, [...new Set([id, ...snapshot().split(",")])].slice(0, 500).join(","));
    window.dispatchEvent(new Event(readKey));
  } catch {}
}
function normalize(text: string) {
  return text.toLocaleLowerCase("tr-TR").replace(/\s+/g, "");
}

export default function OrdersBoard({ orders }: { orders: OrderRecord[] }) {
  const read = new Set(useSyncExternalStore(subscribe, snapshot, () => "").split(","));
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const initial = params.get("filtre") as Filter | null;
  const [filter, setFilterState] = useState<Filter>(initial && FILTERS.includes(initial) ? initial : "islem");
  const [query, setQuery] = useState(params.get("siparis") ?? "");

  const setFilter = (f: Filter) => {
    setFilterState(f);
    router.replace(f === "islem" ? pathname : `${pathname}?filtre=${f}`, { scroll: false });
  };

  const grouped = useMemo(() => orders.map((o) => ({ order: o, group: orderGroup(o) })), [orders]);
  const today = dayKey();
  const counts = useMemo(() => {
    const c = Object.fromEntries(FILTERS.map((f) => [f, 0])) as Record<Filter, number>;
    for (const { group, order } of grouped) {
      if (isTest(order)) {
        c.test++;
        continue;
      }
      if (accepted(order) && dayKey(order.createdAt) === today) c.bugun++;
      c[group]++;
      c.tumu++;
      if (ACTION_GROUPS.includes(group)) c.islem++;
    }
    return c;
  }, [grouped, today]);

  const visible = useMemo(() => {
    const q = normalize(query);
    return (
      grouped
        .filter(({ group, order }) =>
          isTest(order)
            ? filter === "test"
            : filter === "bugun"
              ? accepted(order) && dayKey(order.createdAt) === today
              : filter === "tumu" || (filter === "islem" ? ACTION_GROUPS.includes(group) : group === filter),
        )
        .filter(
          ({ order: o }) =>
            !q ||
            [o.id, o.customerName, o.email, o.phone, o.cargo?.takipNo ?? ""].some((v) => normalize(v).includes(q)),
        )
        // İşlem bekleyenlerde en eski önce (sıra bekleyen), diğerlerinde en yeni önce.
        .sort((a, b) =>
          filter === "islem"
            ? a.order.createdAt.localeCompare(b.order.createdAt)
            : b.order.createdAt.localeCompare(a.order.createdAt),
        )
    );
  }, [grouped, filter, query, today]);

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="section-title">Sipariş listesi</h2>
        <label className="relative ml-auto w-full sm:w-72">
          <span className="sr-only">Sipariş ara</span>
          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted">
            <AppIcon name="search" />
          </span>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="İsim, telefon, e-posta, sipariş no..."
            className="w-full rounded-xl border border-cyan-400/15 bg-cyan-400/5 py-2.5 pl-9 pr-3.5 text-sm outline-none placeholder:text-muted focus:border-cyan-400/50"
          />
        </label>
      </div>

      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Sipariş filtresi">
        {FILTERS.filter((f) => counts[f] > 0 || f === filter || f === "islem" || f === "tumu").map((f) => (
          <button
            key={f}
            type="button"
            role="tab"
            aria-selected={filter === f}
            onClick={() => setFilter(f)}
            className={`rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors ${
              filter === f
                ? "bg-gradient-to-r from-cyan-500 to-teal-500 text-slate-950"
                : "glass text-muted hover:text-foreground"
            }`}
          >
            {FILTER_LABELS[f]} <span className="opacity-70">{counts[f]}</span>
          </button>
        ))}
      </div>

      {filter !== "islem" && filter !== "tumu" && filter !== "test" && filter !== "bugun" && (
        <p className="text-sm text-muted">{GROUP_HINTS[filter]}</p>
      )}

      {visible.length === 0 ? (
        <div className="glass rounded-3xl px-6 py-14 text-center text-sm text-muted">
          {query
            ? "Aramaya uyan sipariş yok."
            : filter === "islem"
              ? "Bekleyen iş yok. Her şey yolunda."
              : "Bu grupta sipariş yok."}
        </div>
      ) : (
        <div>
          {visible.map(({ order: o, group }) => (
            <details
              key={o.id}
              onToggle={(e) => {
                if (e.currentTarget.open) markRead(o.id);
              }}
              open={params.get("siparis") === o.id || undefined}
            >
              <summary className="line">
                <span aria-hidden>›</span>
                <span className="min-w-36 flex-1">
                  <strong>{o.customerName}</strong>{" "}
                  {accepted(o) && dayKey(o.createdAt) === today && !read.has(o.id) && (
                    <span className="new-order">Yeni</span>
                  )}
                  <small className="block text-muted">
                    {o.id} ·{" "}
                    {new Date(o.createdAt).toLocaleString("tr-TR", {
                      timeZone: "Europe/Istanbul",
                      dateStyle: "short",
                      timeStyle: "short",
                    })}
                  </small>
                </span>
                <strong>{formatPrice(o.total)}</strong>
                <span className="min-w-32">
                  {o.paymentStatus === "odendi"
                    ? "Ödendi"
                    : o.paymentStatus === "basarisiz"
                      ? o.reminderAt ? "Hatırlatma eklendi" : "Ödeme alınmadı"
                      : "Ödeme bekliyor"}
                </span>
                <span className="min-w-36 font-semibold text-teal-300">
                  {o.status === "hazirlaniyor" && group === "hazirlanacak" ? "Hazırlanıyor" : GROUP_LABELS[group]}
                </span>
              </summary>
              <OrderCard order={o} />
            </details>
          ))}
        </div>
      )}
    </section>
  );
}
