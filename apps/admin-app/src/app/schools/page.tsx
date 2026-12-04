import Link from "next/link";
import { desc } from "drizzle-orm";
import { createAdminDb, adminSchema } from "@sms/shared";
import {
  Badge,
  Button,
  EmptyState,
  PageHeader,
  ResponsiveTable,
} from "@sms/ui";
import { requireAdminRole } from "@/lib/auth-guards";
import { AdminShell } from "@/components/admin-shell";

interface SchoolListRow {
  id: string;
  name: string;
  shortName: string;
  status: string;
  collectionMode: string;
  onboardingStep: number;
  domain: string | null;
}

export default async function SchoolsListPage() {
  const dbConfigured = Boolean(process.env.ADMIN_DATABASE_URL);
  let userName = "Platform Owner";
  let rows: SchoolListRow[] = [];

  if (dbConfigured) {
    const session = await requireAdminRole(["owner", "finance", "support"]);
    userName = `${session.user.name || "Admin"} (${session.user.role})`;
    const db = createAdminDb();
    rows = await db
      .select({
        id: adminSchema.schools.id,
        name: adminSchema.schools.name,
        shortName: adminSchema.schools.shortName,
        status: adminSchema.schools.status,
        collectionMode: adminSchema.schools.collectionMode,
        onboardingStep: adminSchema.schools.onboardingStep,
        domain: adminSchema.schools.domain,
      })
      .from(adminSchema.schools)
      .orderBy(desc(adminSchema.schools.createdAt));
  }

  return (
    <AdminShell userName={userName}>
      <PageHeader
        title="Schools"
        description="Onboard new schools, manage branding, and check launch status."
        action={
          <div className="flex gap-2">
            <Link href="/support">
              <Button variant="secondary">Support tools</Button>
            </Link>
            <Link href="/schools/new">
              <Button>Add school</Button>
            </Link>
          </div>
        }
      />

      <ResponsiveTable
        data={rows}
        getRowKey={(row) => row.id}
        emptyState={
          <EmptyState
            message="No schools added yet. Create your first school to start onboarding."
            action={
              <Link href="/schools/new">
                <Button>Add school</Button>
              </Link>
            }
          />
        }
        columns={[
          {
            key: "name",
            header: "School",
            render: (row) => (
              <div>
                <div className="font-semibold text-[var(--foreground)]">
                  {row.name}
                </div>
                <div className="text-xs text-[var(--foreground-muted)]">
                  {row.domain || row.shortName}
                </div>
              </div>
            ),
          },
          {
            key: "mode",
            header: "Collection mode",
            render: (row) =>
              row.collectionMode === "platform"
                ? "Platform collected"
                : "School collected",
          },
          {
            key: "status",
            header: "Status",
            render: (row) => (
              <Badge
                variant={
                  row.status === "live"
                    ? "success"
                    : row.status === "suspended"
                      ? "error"
                      : "neutral"
                }
              >
                {row.status === "setting_up"
                  ? `Setting up (step ${row.onboardingStep}/7)`
                  : row.status}
              </Badge>
            ),
          },
          {
            key: "actions",
            header: "Actions",
            numeric: true,
            render: (row) => (
              <div className="flex justify-end gap-2">
                <Link href={`/schools/${row.id}/onboarding`}>
                  <Button variant="secondary" size="sm">
                    {row.status === "setting_up" ? "Continue setup" : "Edit"}
                  </Button>
                </Link>
                <Link href={`/schools/${row.id}`}>
                  <Button variant="secondary" size="sm">
                    Open
                  </Button>
                </Link>
              </div>
            ),
          },
        ]}
      />
    </AdminShell>
  );
}
