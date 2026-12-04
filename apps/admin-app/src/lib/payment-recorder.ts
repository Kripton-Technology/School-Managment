import { eq } from "drizzle-orm";
import {
  createAdminDb,
  createSchoolDb,
  adminSchema,
  schoolSchema,
  decryptSecret,
  computeRevenueSplit,
} from "@sms/shared";

export async function recordSchoolPaymentIdempotent(params: {
  schoolId: string;
  studentId: string;
  termId: string;
  reference: string;
  amountPesewas: number;
  channel?: string;
  paidAt?: string;
}) {
  const adminDb = createAdminDb();
  const [school] = await adminDb
    .select()
    .from(adminSchema.schools)
    .where(eq(adminSchema.schools.id, params.schoolId))
    .limit(1);

  if (!school?.encryptedConnectionString || !process.env.ENCRYPTION_KEY) {
    throw new Error(`School ${params.schoolId} database not configured`);
  }

  const conn = decryptSecret(
    school.encryptedConnectionString,
    process.env.ENCRYPTION_KEY
  );
  const schoolDb = createSchoolDb(conn);

  // Idempotency check
  const [existing] = await schoolDb
    .select()
    .from(schoolSchema.paymentsLedger)
    .where(eq(schoolSchema.paymentsLedger.providerReference, params.reference))
    .limit(1);

  if (existing && existing.status === "success") {
    return { alreadyRecorded: true, paymentId: existing.id };
  }

  const split = computeRevenueSplit(
    params.amountPesewas,
    school.platformSharePct
  );

  const [saved] = await schoolDb
    .insert(schoolSchema.paymentsLedger)
    .values({
      studentId: params.studentId,
      termId: params.termId,
      amountPesewas: params.amountPesewas,
      platformSharePesewas: split.platformSharePesewas,
      schoolSharePesewas: split.schoolSharePesewas,
      currency: school.currency,
      provider: "paystack",
      providerReference: params.reference,
      channel: params.channel || null,
      status: "success",
      paidAt: params.paidAt ? new Date(params.paidAt) : new Date(),
    })
    .onConflictDoUpdate({
      target: schoolSchema.paymentsLedger.providerReference,
      set: {
        status: "success",
        channel: params.channel || null,
        paidAt: params.paidAt ? new Date(params.paidAt) : new Date(),
      },
    })
    .returning({ id: schoolSchema.paymentsLedger.id });

  return { alreadyRecorded: false, paymentId: saved.id };
}
