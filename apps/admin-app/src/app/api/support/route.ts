import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { eq, ilike, or } from "drizzle-orm";
import { z } from "zod";
import {
  createAdminDb,
  createSchoolDb,
  adminSchema,
  schoolSchema,
  decryptSecret,
  generateRandomPin,
} from "@sms/shared";
import { requireAdminApiRole } from "@/lib/auth-guards";

const actionSchema = z.object({
  schoolId: z.string().uuid(),
  studentId: z.string().uuid(),
  action: z.enum(["reset_pin", "unlock_term"]),
});

export async function GET(request: Request) {
  const guard = await requireAdminApiRole(["owner", "support"]);
  if (!guard.ok) return guard.response;

  const { searchParams } = new URL(request.url);
  const schoolId = searchParams.get("schoolId") || "";
  const q = searchParams.get("q")?.trim() || "";

  if (!schoolId || !q) {
    return NextResponse.json({ students: [] });
  }

  const adminDb = createAdminDb();
  const [school] = await adminDb
    .select()
    .from(adminSchema.schools)
    .where(eq(adminSchema.schools.id, schoolId))
    .limit(1);

  if (!school?.encryptedConnectionString || !process.env.ENCRYPTION_KEY) {
    return NextResponse.json(
      { error: "School database not connected" },
      { status: 400 }
    );
  }

  const conn = decryptSecret(
    school.encryptedConnectionString,
    process.env.ENCRYPTION_KEY
  );
  const schoolDb = createSchoolDb(conn);

  const students = await schoolDb
    .select({
      id: schoolSchema.students.id,
      studentNumber: schoolSchema.students.studentNumber,
      firstName: schoolSchema.students.firstName,
      lastName: schoolSchema.students.lastName,
    })
    .from(schoolSchema.students)
    .where(
      or(
        ilike(schoolSchema.students.studentNumber, `%${q}%`),
        ilike(schoolSchema.students.firstName, `%${q}%`),
        ilike(schoolSchema.students.lastName, `%${q}%`)
      )
    )
    .limit(20);

  return NextResponse.json({ students });
}

export async function POST(request: Request) {
  const guard = await requireAdminApiRole(["owner", "support"]);
  if (!guard.ok) return guard.response;

  const body = await request.json();
  const parsed = actionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const adminDb = createAdminDb();
  const [school] = await adminDb
    .select()
    .from(adminSchema.schools)
    .where(eq(adminSchema.schools.id, parsed.data.schoolId))
    .limit(1);

  if (!school?.encryptedConnectionString || !process.env.ENCRYPTION_KEY) {
    return NextResponse.json(
      { error: "School database not connected" },
      { status: 400 }
    );
  }

  const conn = decryptSecret(
    school.encryptedConnectionString,
    process.env.ENCRYPTION_KEY
  );
  const schoolDb = createSchoolDb(conn);

  if (parsed.data.action === "reset_pin") {
    const [stu] = await schoolDb
      .select()
      .from(schoolSchema.students)
      .where(eq(schoolSchema.students.id, parsed.data.studentId))
      .limit(1);
    if (!stu) {
      return NextResponse.json({ error: "Student not found" }, { status: 404 });
    }
    const newPin = generateRandomPin();
    const pinHash = await bcrypt.hash(newPin, 10);
    await schoolDb
      .update(schoolSchema.students)
      .set({
        pinHash,
        sessionVersion: stu.sessionVersion + 1,
        updatedAt: new Date(),
      })
      .where(eq(schoolSchema.students.id, stu.id));

    await adminDb.insert(adminSchema.adminAuditLogs).values({
      actorId: guard.session.user.id,
      action: "support.student_pin.reset",
      targetType: "student",
      targetId: stu.id,
      details: { schoolId: school.id },
    });

    return NextResponse.json({ ok: true, newPin });
  }

  const [term] = await schoolDb
    .select()
    .from(schoolSchema.terms)
    .where(eq(schoolSchema.terms.isCurrent, true))
    .limit(1);

  if (!term) {
    return NextResponse.json({ error: "No active term" }, { status: 400 });
  }

  await schoolDb
    .insert(schoolSchema.paymentsLedger)
    .values({
      studentId: parsed.data.studentId,
      termId: term.id,
      amountPesewas: 0,
      platformSharePesewas: 0,
      schoolSharePesewas: 0,
      provider: "support_unlock",
      providerReference: `SUP-${term.id.slice(0, 6)}-${parsed.data.studentId.slice(0, 6)}`,
      status: "success",
      feeExempt: true,
      exemptReason: "Support manual unlock",
      paidAt: new Date(),
    })
    .onConflictDoNothing();

  await adminDb.insert(adminSchema.adminAuditLogs).values({
    actorId: guard.session.user.id,
    action: "support.result.unlocked",
    targetType: "student",
    targetId: parsed.data.studentId,
    details: { schoolId: school.id, termId: term.id },
  });

  return NextResponse.json({ ok: true });
}
