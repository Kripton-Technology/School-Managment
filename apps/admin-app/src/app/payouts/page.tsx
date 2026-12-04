import { desc } from "drizzle-orm";
import { createAdminDb, adminSchema } from "@sms/shared";
import { requireAdminRole } from "@/lib/auth-guards";
import { AdminShell } from "@/components/admin-shell";
import { PayoutsAndSettlementsClient } from "@/components/payouts-client";

export default async function AdminPayoutsPage() {
  const session = await requireAdminRole(["owner", "finance"]);
  const adminDb = createAdminDb();

  const [schools, payouts, settlements] = await Promise.all([
    adminDb
      .select({
        id: adminSchema.schools.id,
        name: adminSchema.schools.name,
        collectionMode: adminSchema.schools.collectionMode,
      })
      .from(adminSchema.schools),
    adminDb
      .select()
      .from(adminSchema.schoolPayouts)
      .orderBy(desc(adminSchema.schoolPayouts.paidAt))
      .limit(20),
    adminDb
      .select()
      .from(adminSchema.schoolSettlements)
      .orderBy(desc(adminSchema.schoolSettlements.createdAt))
      .limit(20),
  ]);

  const schoolMap = new Map(schools.map((s) => [s.id, s.name]));

  return (
    <AdminShell
      userName={`${session.user.name || "Admin"} (${session.user.role})`}
    >
      <PayoutsAndSettlementsClient
        schools={schools}
        initialPayouts={payouts.map((p) => ({
          id: p.id,
          schoolName: schoolMap.get(p.schoolId) || "-",
          termName: p.termName,
          amountGhs: (p.amountPesewas / 100).toFixed(2),
          reference: p.reference,
          paidAt: p.paidAt.toLocaleDateString(),
        }))}
        initialSettlements={settlements.map((s) => ({
          id: s.id,
          schoolName: schoolMap.get(s.schoolId) || "-",
          termName: s.termName,
          paidGhs: (s.paidPesewas / 100).toFixed(2),
          reference: s.reference || "-",
          status: s.status,
        }))}
      />
    </AdminShell>
  );
}
