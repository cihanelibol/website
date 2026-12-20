import "./desk.css";
import Link from "next/link";
import { redirect } from "next/navigation";

import { getAdminUser } from "@/lib/auth";
import AdminNav from "./AdminNav";

export const metadata = {
  title: "Yönetim Paneli | Gri Akvaryum",
  robots: { index: false, follow: false },
};

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const admin = await getAdminUser();
  if (!admin) redirect("/giris");

  return (
    <main id="main-content" className="desk min-h-svh">
      <header className="desk-bar">
        <h1 className="text-lg font-bold">
          Gri Akvaryum <span className="font-normal text-muted">/ Yönetim</span>
        </h1>
        <Link href="/" className="jump">
          Mağazaya dön ↗
        </Link>
      </header>
      <AdminNav />
      {children}
    </main>
  );
}
