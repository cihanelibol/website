import "./desk.css";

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
    <div className="desk">
      <AdminNav name={admin.name} />
      <main id="main-content" className="workspace">
        {children}
      </main>
    </div>
  );
}
