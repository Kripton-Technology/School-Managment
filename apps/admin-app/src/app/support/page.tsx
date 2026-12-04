import { asc } from "drizzle-orm";
import { createAdminDb, adminSchema } from "@sms/shared";
import { requireAdminRole } from "@/lib/auth-guards";
import { AdminShell } from "@/components/admin-shell";
import { SupportClient } from "@/components/support-client";

export default async function AdminSupportPage() {
  const session = await requireAdminRole(["owner", "support"]);
  const db = createAdminDb();
  const schools = await db
    .select({ id: adminSchema.schools.id, name: adminSchema.schools.name })
    .from(adminSchema.schools)
    .orderBy(asc(adminSchema.schools.name));

  return (
    <AdminShell
      userName={`${session.user.name || "Admin"} (${session.user.role})`}
    >
      <SupportClient schools={schools} />
    </AdminShell>
  );
}
