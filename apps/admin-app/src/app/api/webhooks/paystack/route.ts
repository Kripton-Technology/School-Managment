import { NextResponse } from "next/server";
import {
  createAdminDb,
  adminSchema,
  PaystackPaymentProvider,
} from "@sms/shared";
import { recordSchoolPaymentIdempotent } from "@/lib/payment-recorder";
import { getActivePaystackSecretKey } from "@/lib/paystack-config";

export async function POST(request: Request) {
  const secretKey = await getActivePaystackSecretKey();
  if (!secretKey) {
    return NextResponse.json(
      { error: "PAYSTACK_SECRET_KEY not configured" },
      { status: 500 }
    );
  }

  const rawBody = await request.text();
  const signature = request.headers.get("x-paystack-signature") || "";
  const paystack = new PaystackPaymentProvider(secretKey);

  if (!paystack.verifyWebhookSignature(rawBody, signature)) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }

  const event = JSON.parse(rawBody) as {
    event: string;
    data?: {
      reference?: string;
      amount?: number;
      channel?: string;
      paid_at?: string;
      metadata?: {
        schoolId?: string;
        studentId?: string;
        termId?: string;
      };
    };
  };

  const adminDb = createAdminDb();
  const ref = event.data?.reference || "unknown";

  if (event.event !== "charge.success") {
    await adminDb.insert(adminSchema.webhookEvents).values({
      eventType: event.event,
      reference: ref,
      status: "ignored",
    });
    return NextResponse.json({ received: true });
  }

  const schoolId = event.data?.metadata?.schoolId;
  const studentId = event.data?.metadata?.studentId;
  const termId = event.data?.metadata?.termId;
  const amount = Number(event.data?.amount ?? 0);

  if (!schoolId || !studentId || !termId || amount <= 0) {
    await adminDb.insert(adminSchema.webhookEvents).values({
      eventType: event.event,
      reference: ref,
      status: "failed",
      errorMessage: "Missing schoolId, studentId, termId, or amount in metadata",
    });
    return NextResponse.json({ received: true });
  }

  try {
    await recordSchoolPaymentIdempotent({
      schoolId,
      studentId,
      termId,
      reference: ref,
      amountPesewas: amount,
      channel: event.data?.channel,
      paidAt: event.data?.paid_at,
    });

    await adminDb.insert(adminSchema.webhookEvents).values({
      eventType: event.event,
      reference: ref,
      schoolId,
      status: "processed",
    });
  } catch (err) {
    await adminDb.insert(adminSchema.webhookEvents).values({
      eventType: event.event,
      reference: ref,
      schoolId,
      status: "failed",
      errorMessage: err instanceof Error ? err.message : "Webhook processing error",
    });
    return NextResponse.json({ error: "Processing error" }, { status: 500 });
  }

  return NextResponse.json({ received: true });
}
