import { redirect } from "next/navigation";
import { getAdmin } from "@/lib/admin/session";
import AdminLoginForm from "@/components/admin/AdminLoginForm";

export default async function Page() {
  if (await getAdmin()) redirect("/admin");
  return <AdminLoginForm />;
}
