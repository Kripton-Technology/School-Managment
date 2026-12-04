import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import {
  createAdminDb,
  createSchoolDb,
  adminSchema,
  schoolSchema,
  decryptSecret,
} from "@sms/shared";
import { requireAdminApiRole } from "@/lib/auth-guards";

const payoutSchema = z.object({
  action: z.literal("record_payout"),
  schoolId: z.string().uuid(),
  termName: z.string().min(1),
  amountGhs: z.number().positive(),
  reference: z.string().min(2),
});

const settlementSchema = z.object({
  action: z.literal("record_settlement"),
  schoolId: z.string().uuid(),
  termName: z.string().min(1),
  paidGhs: z.number().min(0),
  reference: z.string().min(2),
  status: z.enum(["partial", "settled"]),
  openTermAccess: z.boolean().default(true),
});

export async function POST(request: Request) {
  const guard = await requireAdminApiRole(["owner", "finance"]);
  if (!guard.ok) return guard.response;

  const body = await request.json();
  const adminDb = createAdminDb();

  if (body.action === "record_payout") {
    const parsed = payoutSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid payout" },
        { status: 400 }
      );
    }

    const [created] = await adminDb
      .insert(adminSchema.schoolPayouts)
      .values({
        schoolId: parsed.data.schoolId,
        termName: parsed.data.termName.trim(),
        amountPesewas: Math.round(parsed.data.amountGhs * 100),
        reference: parsed.data.reference.trim(),
        paidByAdminId: guard.session.user.id,
      })
      .returning();

    await adminDb.insert(adminSchema.adminAuditLogs).values({
      actorId: guard.session.user.id,
      action: "payout.recorded",
      targetType: "school",
      targetId: parsed.data.schoolId,
      details: { amountGhs: parsed.data.amountGhs, reference: parsed.data.reference },
    });

    return NextResponse.json({ payout: created }, { status: 201 });
  }

  if (body.action === "record_settlement") {
    const parsed = settlementSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid settlement" },
        { status: 400 }
      );
    }

    const [created] = await adminDb
      .insert(adminSchema.schoolSettlements)
      .values({
        schoolId: parsed.data.schoolId,
        termName: parsed.data.termName.trim(),
        paidPesewas: Math.round(parsed.data.paidGhs * 100),
        reference: parsed.data.reference.trim(),
        status: parsed.data.status,
        settledByAdminId: guard.session.user.id,
        settledAt: new Date(),
      })
      .returning();

    // Open result access in the school's own DB if requested
    if (parsed.data.openTermAccess) {
      const [school] = await adminDb
        .select()
        .from(adminSchema.schools)
        .where(eq(adminSchema.schools.id, parsed.data.schoolId))
        .limit(1);

      if (school?.encryptedConnectionString && process.env.ENCRYPTION_KEY) {
        const conn = decryptSecret(
          school.encryptedConnectionString,
          process.env.ENCRYPTION_KEY
        );
        const schoolDb = createSchoolDb(conn);
        await schoolDb
          .update(schoolSchema.terms)
          .set({ accessOpen: true })
          .where(eq(schoolSchema.terms.isCurrent, true));
      }
    }

    await adminDb.insert(adminSchema.adminAuditLogs).values({
      actorId: guard.session.user.id,
      action: "settlement.recorded",
      targetType: "school",
      targetId: parsed.data.schoolId,
      details: {
        status: parsed.data.status,
        paidGhs: parsed.data.paidGhs,
        openTermAccess: parsed.data.openTermAccess,
      },
    });

    return NextResponse.json({ settlement: created }, { status: 201 });
  }

  return NextResponse.json({ error: "Invalid action" }, { status: 400 });
}
