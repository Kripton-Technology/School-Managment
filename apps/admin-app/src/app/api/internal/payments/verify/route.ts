import { NextResponse } from "next/server";
import { z } from "zod";
import {
  PaystackPaymentProvider,
  verifyInternalSignature,
} from "@sms/shared";
import { recordSchoolPaymentIdempotent } from "@/lib/payment-recorder";
import { getActivePaystackSecretKey } from "@/lib/paystack-config";

const verifySchema = z.object({
  reference: z.string().min(3),
  schoolId: z.string().uuid(),
  studentId: z.string().uuid(),
  termId: z.string().uuid(),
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

  const parsed = verifySchema.safeParse(JSON.parse(rawBody));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const paystack = new PaystackPaymentProvider(paystackSecret);
  const tx = await paystack.verifyTransaction(parsed.data.reference);

  if (tx.status !== "success") {
    return NextResponse.json({ unlocked: false, status: tx.status });
  }

  await recordSchoolPaymentIdempotent({
    schoolId: parsed.data.schoolId,
    studentId: parsed.data.studentId,
    termId: parsed.data.termId,
    reference: tx.reference,
    amountPesewas: tx.amountPesewas,
    channel: tx.channel,
    paidAt: tx.paidAt,
  });

  return NextResponse.json({ unlocked: true, reference: tx.reference });
}
