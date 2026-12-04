import { asc } from "drizzle-orm";
import { createAdminDb, adminSchema } from "@sms/shared";
import { requireAdminRole } from "@/lib/auth-guards";
import { AdminShell } from "@/components/admin-shell";
import { TeamManagerClient } from "@/components/team-manager-client";

export default async function AdminTeamPage() {
  const session = await requireAdminRole(["owner"]);
  const db = createAdminDb();

  const members = await db
    .select({
      id: adminSchema.adminUsers.id,
      name: adminSchema.adminUsers.name,
      email: adminSchema.adminUsers.email,
      role: adminSchema.adminUsers.role,
      totpEnabled: adminSchema.adminUsers.totpEnabled,
      isActive: adminSchema.adminUsers.isActive,
    })
    .from(adminSchema.adminUsers)
    .orderBy(asc(adminSchema.adminUsers.name));

  return (
    <AdminShell
      userName={`${session.user.name || "Owner"} (${session.user.role})`}
    >
      <TeamManagerClient initialMembers={members} />
    </AdminShell>
  );
}
