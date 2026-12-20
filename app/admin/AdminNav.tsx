"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef, useSyncExternalStore } from "react";
import AppIcon from "@/components/AppIcon";

const sections = [
  ["", "Genel bakış", "grid", "Mağazanızın günlük özeti"],
  ["siparisler", "Siparişler", "basket", "Ödemeler, hazırlık ve gönderiler"],
  ["urunler", "Ürün analizi", "chart", "İlgi, satış ve stok performansı"],
  ["ziyaretciler", "Ziyaretçiler", "users", "Ziyaret kaynakları ve alışveriş davranışları"],
  ["rakipler", "Rakip analizi", "compare", "Piyasa fiyatları ve takip ettiğiniz teklifler"],
  ["uyeler", "Üyeler", "user", "Müşteri hesapları"],
  ["yorumlar", "Yorumlar", "message", "Ürün değerlendirmeleri"],
  ["denetim", "Denetim kaydı", "file", "Mağaza hareketleri"],
  ["guvenlik", "Güvenlik", "shield", "Yönetici hesabı"],
];
const paths: Record<string, string> = {
  grid: "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z",
  chart: "M3 12h4v9H3zM10 3h4v18h-4zM17 8h4v13h-4z",
  compare: "M12 4v16M7 20h10 M4 7l16-2 M5 7l-4 8q4 5 8 0l-4-8M19 5l-4 8q4 5 8 0l-4-8",
  menu: "M3 6h18M3 12h18M3 18h18",
  expand: "M8 3H3v5M16 3h5v5M3 16v5h5M16 21h5v-5",
  store: "M4 10v11h16V10M4 3h16l2 6a3 3 0 0 1-5 2 3 3 0 0 1-5 0 3 3 0 0 1-5 0 3 3 0 0 1-5-2zM9 21v-6h6v6",
};
function Icon({ name }: { name: string }) {
  return paths[name] ? (
    <svg
      aria-hidden
      width="21"
      height="21"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <path d={paths[name]} />
    </svg>
  ) : (
    <AppIcon name={name} size={21} />
  );
}
const preference = "gri-admin-expanded";
function subscribe(update: () => void) {
  window.addEventListener(preference, update);
  window.addEventListener("storage", update);
  return () => {
    window.removeEventListener(preference, update);
    window.removeEventListener("storage", update);
  };
}
let fallback: boolean | undefined;
function isExpanded() {
  try {
    return localStorage.getItem(preference) !== "no";
  } catch {
    return fallback ?? true;
  }
}
export default function AdminNav({ name }: { name: string }) {
  const expanded = useSyncExternalStore(subscribe, isExpanded, () => true);
  const path = usePathname();
  const slug = path.split("/")[2] ?? "";
  const current = sections.find((s) => s[0] === slug) ?? sections[0];
  const menu = useRef<HTMLDialogElement>(null);
  const first = name?.trim().split(" ")[0];
  const search = (
    <form action="/admin/rakipler" className="desk-search" role="search">
      <input
        type="search"
        name="ara"
        aria-label="Katalogda ürün veya barkod ara"
        placeholder="Ürün veya barkod ara"
        required
      />
      <button aria-label="Fiyat karşılaştırmak için ara">
        <Icon name="search" />
      </button>
    </form>
  );
  const nav = sections.map(([key, label, icon]) => (
    <Link
      key={key}
      href={key ? "/admin/" + key : "/admin"}
      prefetch={false}
      aria-label={label}
      aria-current={slug === key ? "page" : undefined}
      onClick={() => menu.current?.close()}
    >
      <Icon name={icon} />
      <span>{label}</span>
    </Link>
  ));
  return (
    <>
      <aside className="rail" data-expanded={expanded}>
        <div className="rail-head">
          <Link href="/admin" className="brand-mark" aria-label="Gri Akvaryum">
            <AppIcon name="fish" size={34} />
            <span>
              Gri Akvaryum<small>Yönetim paneli</small>
            </span>
          </Link>
          <button
            type="button"
            className="rail-switch"
            aria-expanded={expanded}
            aria-controls="desk-navigation"
            aria-label={expanded ? "Menüyü daralt" : "Menüyü genişlet"}
            title={expanded ? "Menüyü daralt" : "Menüyü genişlet"}
            onClick={() => {
              try {
                localStorage.setItem(preference, expanded ? "no" : "yes");
              } catch {
                fallback = !expanded;
              }
              window.dispatchEvent(new Event(preference));
            }}
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              aria-hidden="true"
              stroke="currentColor"
              fill="none"
              strokeWidth="2"
            >
              <path d="m15 6-6 6 6 6" />
            </svg>
          </button>
        </div>
        {search}
        <nav id="desk-navigation" aria-label="Yönetim">
          <small>Mağaza</small>
          {nav.slice(0, 5)}
          <small>Yönetim</small>
          {nav.slice(5)}
        </nav>
        <Link className="avatar" aria-label="Hesabım" href="/hesap" title={name}>
          <b>{first?.[0]?.toLocaleUpperCase("tr-TR") || "G"}</b>
          <span>
            {first || "Hesabım"}
            <small>Yönetici</small>
          </span>
        </Link>
      </aside>
      <header className="desk-top">
        <button
          className="round mobile-toggle"
          aria-label="Menüyü aç"
          onClick={() => menu.current?.showModal()}
        >
          <Icon name="menu" />
        </button>
        <div className="welcome">
          <h1>{slug ? current[1] : first ? "Merhaba, " + first + "!" : "Genel bakış"}</h1>
          <p>{current[3]}</p>
        </div>

        <Link className="round" title="Mağazaya dön" aria-label="Mağazaya dön" href="/">
          <Icon name="store" />
          <span>Mağazaya dön</span>
        </Link>
        <button
          type="button"
          className="round fullscreen"
          title="Tam ekranı aç veya kapat"
          aria-label="Tam ekranı aç veya kapat"
          onClick={() => {
            if (document.fullscreenElement) void document.exitFullscreen();
            else void document.documentElement.requestFullscreen?.().catch(() => {});
          }}
        >
          <Icon name="expand" />
        </button>
      </header>
      <dialog
        className="desk-menu"
        ref={menu}
        aria-label="Yönetim menüsü"
        onClick={(e) => {
          if (e.target === menu.current) menu.current.close();
        }}
      >
        <div className="desk-bar">
          <strong>Gri Akvaryum</strong>
          <button aria-label="Menüyü kapat" className="round" onClick={() => menu.current?.close()}>
            <Icon name="close" />
          </button>
        </div>
        {search}
        <nav>{nav}</nav>
      </dialog>
    </>
  );
}
