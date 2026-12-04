import { desc } from "drizzle-orm";
import { createAdminDb, adminSchema } from "@sms/shared";
import { EmptyState, PageHeader, ResponsiveTable } from "@sms/ui";
import { requireAdminRole } from "@/lib/auth-guards";
import { AdminShell } from "@/components/admin-shell";

export default async function AdminAuditLogPage() {
  const session = await requireAdminRole(["owner"]);
  const adminDb = createAdminDb();

  const logs = await adminDb
    .select()
    .from(adminSchema.adminAuditLogs)
    .orderBy(desc(adminSchema.adminAuditLogs.createdAt))
    .limit(100);

  return (
    <AdminShell
      userName={`${session.user.name || "Admin"} (${session.user.role})`}
    >
      <PageHeader
        title="Audit log"
        description="Immutable record of admin logins, school changes, and payouts."
      />

      <ResponsiveTable
        data={logs}
        getRowKey={(l) => l.id}
        emptyState={<EmptyState message="No audit log entries yet." />}
        columns={[
          {
            key: "time",
            header: "Time",
            render: (l) => l.createdAt.toLocaleString(),
          },
          { key: "action", header: "Action", render: (l) => l.action },
          {
            key: "target",
            header: "Target",
            render: (l) => `${l.targetType} ${l.targetId || ""}`,
          },
          { key: "ip", header: "IP", render: (l) => l.ipAddress || "-" },
        ]}
      />
    </AdminShell>
  );
}
