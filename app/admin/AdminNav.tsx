"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
const main = [
  ["", "Genel bakış"],
  ["siparisler", "Siparişler"],
  ["urunler", "Ürün analizi"],
  ["ziyaretciler", "Ziyaretçiler"],
  ["rakipler", "Rakip analizi"],
];
const other = [
  ["uyeler", "Üyeler"],
  ["yorumlar", "Yorumlar"],
  ["guvenlik", "Güvenlik"],
  ["denetim", "Denetim kaydı"],
];
export default function AdminNav() {
  const path = usePathname();
  function link([slug, title]: string[]) {
    const href = "/admin" + (slug ? "/" + slug : "");
    return (
      <Link key={href} prefetch={false} href={href} aria-current={path === href ? "page" : undefined}>
        {title}
      </Link>
    );
  }
  return (
    <nav aria-label="Yönetim" className="desk-nav">
      {main.map(link)}
      <details key={path}>
        <summary>{other.find(([s]) => path.endsWith("/" + s))?.[1] ?? "Diğer"}</summary>
        <div>{other.map(link)}</div>
      </details>
    </nav>
  );
}
