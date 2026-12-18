import { prisma } from "@/lib/prisma";
import { getAdmin } from "@/lib/admin/session";
import AdminManager from "@/components/admin/AdminManager";
import { Title } from "@/components/admin/ui";

export default async function Page() {
  const me = await getAdmin();
  const admins = await prisma.adminUser.findMany({ orderBy: { createdAt: "asc" } });
  return (
    <>
      <Title sub="People who can sign in to this dashboard. Every action they take is in the audit log.">Admins</Title>
      <AdminManager me={me!.id} admins={admins.map((a) => ({ id: a.id, name: a.name, email: a.email, created: a.createdAt.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" }) }))} />
    </>
  );
}
