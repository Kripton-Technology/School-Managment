import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import {
  createAdminDb,
  adminSchema,
  encryptSecret,
} from "@sms/shared";
import { requireAdminApiRole } from "@/lib/auth-guards";
import { getActivePaystackSecretKey } from "@/lib/paystack-config";

function maskSecret(key: string): string {
  const trimmed = key.trim();
  if (trimmed.length <= 10) return "••••••••";
  return `${trimmed.slice(0, 8)}••••${trimmed.slice(-4)}`;
}

const saveSchema = z.object({
  mode: z.enum(["test", "live"]),
  testPublicKey: z.string().optional().default(""),
  testSecretKey: z.string().optional().default(""),
  livePublicKey: z.string().optional().default(""),
  liveSecretKey: z.string().optional().default(""),
});

export async function GET() {
  const guard = await requireAdminApiRole(["owner"]);
  if (!guard.ok) return guard.response;

  const db = createAdminDb();
  const [settings] = await db
    .select()
    .from(adminSchema.platformPaymentSettings)
    .limit(1);

  return NextResponse.json({
    mode: settings?.mode ?? "test",
    testPublicKey: settings?.testPublicKey ?? "",
    testSecretKeyMasked: settings?.testSecretKeyMasked ?? null,
    livePublicKey: settings?.livePublicKey ?? "",
    liveSecretKeyMasked: settings?.liveSecretKeyMasked ?? null,
  });
}

export async function PUT(request: Request) {
  const guard = await requireAdminApiRole(["owner"]);
  if (!guard.ok) return guard.response;

  const encKey = process.env.ENCRYPTION_KEY;
  if (!encKey) {
    return NextResponse.json(
      { error: "ENCRYPTION_KEY is not configured" },
      { status: 500 }
    );
  }

  const body = await request.json();
  const parsed = saveSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid Paystack settings" },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const db = createAdminDb();
  const [existing] = await db
    .select()
    .from(adminSchema.platformPaymentSettings)
    .limit(1);

  const nextTestSecretEnc = d.testSecretKey.trim()
    ? encryptSecret(d.testSecretKey.trim(), encKey)
    : existing?.testSecretKeyEncrypted ?? null;
  const nextTestSecretMask = d.testSecretKey.trim()
    ? maskSecret(d.testSecretKey.trim())
    : existing?.testSecretKeyMasked ?? null;

  const nextLiveSecretEnc = d.liveSecretKey.trim()
    ? encryptSecret(d.liveSecretKey.trim(), encKey)
    : existing?.liveSecretKeyEncrypted ?? null;
  const nextLiveSecretMask = d.liveSecretKey.trim()
    ? maskSecret(d.liveSecretKey.trim())
    : existing?.liveSecretKeyMasked ?? null;

  if (existing) {
    await db
      .update(adminSchema.platformPaymentSettings)
      .set({
        mode: d.mode,
        testPublicKey: d.testPublicKey.trim() || null,
        testSecretKeyEncrypted: nextTestSecretEnc,
        testSecretKeyMasked: nextTestSecretMask,
        livePublicKey: d.livePublicKey.trim() || null,
        liveSecretKeyEncrypted: nextLiveSecretEnc,
        liveSecretKeyMasked: nextLiveSecretMask,
        updatedByAdminId: guard.session.user.id,
        updatedAt: new Date(),
      })
      .where(eq(adminSchema.platformPaymentSettings.id, existing.id));
  } else {
    await db.insert(adminSchema.platformPaymentSettings).values({
      mode: d.mode,
      testPublicKey: d.testPublicKey.trim() || null,
      testSecretKeyEncrypted: nextTestSecretEnc,
      testSecretKeyMasked: nextTestSecretMask,
      livePublicKey: d.livePublicKey.trim() || null,
      liveSecretKeyEncrypted: nextLiveSecretEnc,
      liveSecretKeyMasked: nextLiveSecretMask,
      updatedByAdminId: guard.session.user.id,
    });
  }

  await db.insert(adminSchema.adminAuditLogs).values({
    actorId: guard.session.user.id,
    action: "paystack.settings.updated",
    targetType: "platform_payment_settings",
    details: {
      mode: d.mode,
      updatedTestKey: Boolean(d.testSecretKey.trim()),
      updatedLiveKey: Boolean(d.liveSecretKey.trim()),
    },
  });

  return NextResponse.json({
    ok: true,
    mode: d.mode,
    testSecretKeyMasked: nextTestSecretMask,
    liveSecretKeyMasked: nextLiveSecretMask,
  });
}

export async function POST() {
  const guard = await requireAdminApiRole(["owner"]);
  if (!guard.ok) return guard.response;

  const secretKey = await getActivePaystackSecretKey();
  if (!secretKey || secretKey.includes("replace_me")) {
    return NextResponse.json(
      { error: "Save a valid Paystack secret key for the active mode first." },
      { status: 400 }
    );
  }

  const res = await fetch("https://api.paystack.co/bank?perPage=1", {
    headers: { Authorization: `Bearer ${secretKey}` },
  });
  const data = (await res.json()) as { status?: boolean; message?: string };

  if (!res.ok || !data.status) {
    return NextResponse.json(
      { error: data.message || "Paystack rejected this secret key." },
      { status: 400 }
    );
  }

  return NextResponse.json({
    ok: true,
    message: "Paystack connection verified.",
  });
}
