import Link from "next/link";
import { desc } from "drizzle-orm";
import {
  createAdminDb,
  createSchoolDb,
  adminSchema,
  schoolSchema,
  decryptSecret,
} from "@sms/shared";
import { Badge, Button, EmptyState, PageHeader, ResponsiveTable } from "@sms/ui";
import { requireAdminRole } from "@/lib/auth-guards";
import { AdminShell } from "@/components/admin-shell";

interface LedgerItem {
  id: string;
  schoolName: string;
  reference: string;
  amountGhs: string;
  platformShareGhs: string;
  schoolShareGhs: string;
  status: string;
  channel: string;
  paidAt: string;
}

export default async function AdminPaymentsLedgerPage() {
  const session = await requireAdminRole(["owner", "finance"]);
  const adminDb = createAdminDb();
  const schools = await adminDb
    .select()
    .from(adminSchema.schools)
    .orderBy(desc(adminSchema.schools.createdAt));

  const ledgerItems: LedgerItem[] = [];

  if (process.env.ENCRYPTION_KEY) {
    for (const s of schools) {
      if (!s.encryptedConnectionString) continue;
      try {
        const conn = decryptSecret(
          s.encryptedConnectionString,
          process.env.ENCRYPTION_KEY
        );
        const schoolDb = createSchoolDb(conn);
        const rows = await schoolDb
          .select()
          .from(schoolSchema.paymentsLedger)
          .orderBy(desc(schoolSchema.paymentsLedger.createdAt))
          .limit(30);

        for (const r of rows) {
          ledgerItems.push({
            id: `${s.id}-${r.id}`,
            schoolName: s.name,
            reference: r.providerReference,
            amountGhs: `${r.currency} ${(r.amountPesewas / 100).toFixed(2)}`,
            platformShareGhs: `${r.currency} ${(r.platformSharePesewas / 100).toFixed(2)}`,
            schoolShareGhs: `${r.currency} ${(r.schoolSharePesewas / 100).toFixed(2)}`,
            status: r.feeExempt ? "exempt" : r.status,
            channel: r.channel || r.provider,
            paidAt: (r.paidAt || r.createdAt).toLocaleDateString(),
          });
        }
      } catch {
        // Skip unreachable school DB
      }
    }
  }

  return (
    <AdminShell
      userName={`${session.user.name || "Admin"} (${session.user.role})`}
    >
      <PageHeader
        title="Payments ledger"
        description="Every result-fee transaction across connected schools."
        action={
          <Link href="/settings/paystack">
            <Button variant="secondary">Paystack settings</Button>
          </Link>
        }
      />

      <ResponsiveTable
        data={ledgerItems}
        getRowKey={(r) => r.id}
        emptyState={
          <EmptyState message="No payments recorded across schools yet." />
        }
        columns={[
          { key: "school", header: "School", render: (r) => r.schoolName },
          { key: "ref", header: "Reference", render: (r) => r.reference },
          {
            key: "amount",
            header: "Amount",
            numeric: true,
            render: (r) => r.amountGhs,
          },
          {
            key: "platform",
            header: "Platform",
            numeric: true,
            render: (r) => r.platformShareGhs,
          },
          {
            key: "schoolShare",
            header: "School",
            numeric: true,
            render: (r) => r.schoolShareGhs,
          },
          {
            key: "status",
            header: "Status",
            render: (r) => (
              <Badge
                variant={
                  r.status === "success" || r.status === "exempt"
                    ? "success"
                    : r.status === "failed"
                      ? "error"
                      : "neutral"
                }
              >
                {r.status}
              </Badge>
            ),
          },
        ]}
      />
    </AdminShell>
  );
}
