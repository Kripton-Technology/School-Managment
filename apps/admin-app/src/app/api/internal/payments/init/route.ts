import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import {
  createAdminDb,
  adminSchema,
  PaystackPaymentProvider,
  verifyInternalSignature,
} from "@sms/shared";
import { getActivePaystackSecretKey } from "@/lib/paystack-config";

const initSchema = z.object({
  schoolId: z.string().uuid(),
  studentId: z.string().uuid(),
  termId: z.string().uuid(),
  email: z.string().email(),
  callbackUrl: z.string().url(),
});

export async function POST(request: Request) {
  const internalSecret = process.env.INTERNAL_API_SECRET;
  const paystackSecret = await getActivePaystackSecretKey();
  if (!internalSecret || !paystackSecret) {
    return NextResponse.json(
      { error: "Payment service not configured" },
      { status: 500 }
    );
  }

  const rawBody = await request.text();
  const signature = request.headers.get("x-internal-signature") || "";
  if (!verifyInternalSignature(rawBody, signature, internalSecret)) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }

  const parsed = initSchema.safeParse(JSON.parse(rawBody));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const adminDb = createAdminDb();
  const [school] = await adminDb
    .select()
    .from(adminSchema.schools)
    .where(eq(adminSchema.schools.id, parsed.data.schoolId))
    .limit(1);

  if (!school) {
    return NextResponse.json({ error: "School not found" }, { status: 404 });
  }
  if (school.collectionMode !== "platform") {
    return NextResponse.json(
      { error: "This school collects result fees directly" },
      { status: 400 }
    );
  }

  const reference = `SMS-${school.shortName.toUpperCase()}-${Date.now().toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 6)
    .toUpperCase()}`;

  const paystack = new PaystackPaymentProvider(paystackSecret);
  const result = await paystack.initializeTransaction({
    email: parsed.data.email,
    amountPesewas: school.resultFeePesewas,
    reference,
    callbackUrl: parsed.data.callbackUrl,
    subaccountCode: school.paystackSubaccountCode || undefined,
    metadata: {
      schoolId: school.id,
      studentId: parsed.data.studentId,
      termId: parsed.data.termId,
    },
  });

  return NextResponse.json(result);
}
