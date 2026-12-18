import { redirect } from "next/navigation";
import { getAdmin } from "@/lib/admin/session";
import AdminNav from "@/components/admin/AdminNav";

export const dynamic = "force-dynamic";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const admin = await getAdmin();
  if (!admin) redirect("/admin/login");
  return (
    <div className="flex min-h-dvh">
      <AdminNav name={admin.name} />
      <main className="min-w-0 flex-1 p-8">{children}</main>
    </div>
  );
}
