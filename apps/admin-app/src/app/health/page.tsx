import { desc, eq, sql } from "drizzle-orm";
import { createAdminDb, adminSchema } from "@sms/shared";
import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  PageHeader,
  ResponsiveTable,
} from "@sms/ui";
import { requireAdminRole } from "@/lib/auth-guards";
import { AdminShell } from "@/components/admin-shell";

export default async function AdminHealthPage() {
  const session = await requireAdminRole(["owner", "support"]);
  const adminDb = createAdminDb();

  let dbSizeMb = 0;
  try {
    const res = await adminDb.execute(
      sql`SELECT pg_database_size(current_database())::bigint AS bytes`
    );
    const bytes = Number(res.rows[0]?.bytes ?? 0);
    dbSizeMb = Math.round((bytes / (1024 * 1024)) * 10) / 10;
  } catch {
    dbSizeMb = 0;
  }

  const [failedWebhooks, recentWebhooks] = await Promise.all([
    adminDb
      .select({ count: sql<number>`count(*)::int` })
      .from(adminSchema.webhookEvents)
      .where(eq(adminSchema.webhookEvents.status, "failed")),
    adminDb
      .select()
      .from(adminSchema.webhookEvents)
      .orderBy(desc(adminSchema.webhookEvents.createdAt))
      .limit(15),
  ]);

  const neonFreeLimitMb = 512;
  const nearLimit = dbSizeMb > neonFreeLimitMb * 0.8;

  return (
    <AdminShell
      userName={`${session.user.name || "Admin"} (${session.user.role})`}
    >
      <PageHeader
        title="System health"
        description="Monitor Neon free-tier usage and Paystack webhook events."
      />

      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <Card>
            <CardHeader>
              <CardDescription>Admin database size (Neon free: 512 MB)</CardDescription>
              <CardTitle className="text-2xl tabular-nums">
                {dbSizeMb} MB
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-2">
              <Badge variant={nearLimit ? "warning" : "success"}>
                {nearLimit ? "Approaching free limit" : "Healthy"}
              </Badge>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardDescription>Failed webhook events</CardDescription>
              <CardTitle className="text-2xl tabular-nums">
                {failedWebhooks[0]?.count ?? 0}
              </CardTitle>
            </CardHeader>
            <CardContent />
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Recent webhook events</CardTitle>
          </CardHeader>
          <CardContent className="pt-4">
            <ResponsiveTable
              data={recentWebhooks}
              getRowKey={(w) => w.id}
              columns={[
                { key: "event", header: "Event", render: (w) => w.eventType },
                { key: "ref", header: "Reference", render: (w) => w.reference },
                {
                  key: "status",
                  header: "Status",
                  render: (w) => (
                    <Badge
                      variant={
                        w.status === "processed"
                          ? "success"
                          : w.status === "failed"
                            ? "error"
                            : "neutral"
                      }
                    >
                      {w.status}
                    </Badge>
                  ),
                },
                {
                  key: "err",
                  header: "Details",
                  render: (w) => w.errorMessage || "-",
                },
              ]}
            />
          </CardContent>
        </Card>
      </div>
    </AdminShell>
  );
}
