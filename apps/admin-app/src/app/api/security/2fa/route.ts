import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import {
  createAdminDb,
  adminSchema,
  encryptSecret,
  decryptSecret,
  generateTotpSecret,
  generateTotpQrDataUrl,
  verifyTotpCode,
} from "@sms/shared";
import { requireAdminApiRole } from "@/lib/auth-guards";

const verifySchema = z.object({
  code: z.string().regex(/^\d{6}$/, "Enter a 6-digit code"),
});

export async function POST() {
  const guard = await requireAdminApiRole(["owner", "finance", "support"]);
  if (!guard.ok) return guard.response;

  const encKey = process.env.ENCRYPTION_KEY;
  if (!encKey) {
    return NextResponse.json(
      { error: "ENCRYPTION_KEY is not configured" },
      { status: 500 }
    );
  }

  const db = createAdminDb();
  const { secretBase32, otpauthUri } = generateTotpSecret(
    guard.session.user.email || guard.session.user.id
  );
  const qrDataUrl = await generateTotpQrDataUrl(otpauthUri);

  // Save encrypted secret with totpEnabled=false until verified
  await db
    .update(adminSchema.adminUsers)
    .set({
      totpSecretEncrypted: encryptSecret(secretBase32, encKey),
      totpEnabled: false,
      updatedAt: new Date(),
    })
    .where(eq(adminSchema.adminUsers.id, guard.session.user.id));

  return NextResponse.json({
    qrDataUrl,
    manualSecret: secretBase32,
  });
}

export async function PUT(request: Request) {
  const guard = await requireAdminApiRole(["owner", "finance", "support"]);
  if (!guard.ok) return guard.response;

  const encKey = process.env.ENCRYPTION_KEY;
  if (!encKey) {
    return NextResponse.json(
      { error: "ENCRYPTION_KEY is not configured" },
      { status: 500 }
    );
  }

  const body = await request.json();
  const parsed = verifySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid code" },
      { status: 400 }
    );
  }

  const db = createAdminDb();
  const [user] = await db
    .select()
    .from(adminSchema.adminUsers)
    .where(eq(adminSchema.adminUsers.id, guard.session.user.id))
    .limit(1);

  if (!user?.totpSecretEncrypted) {
    return NextResponse.json(
      { error: "Generate a 2FA secret first." },
      { status: 400 }
    );
  }

  const secret = decryptSecret(user.totpSecretEncrypted, encKey);
  if (!verifyTotpCode(secret, parsed.data.code)) {
    return NextResponse.json(
      { error: "Code did not match. Check your device time and try again." },
      { status: 400 }
    );
  }

  await db
    .update(adminSchema.adminUsers)
    .set({
      totpEnabled: true,
      updatedAt: new Date(),
    })
    .where(eq(adminSchema.adminUsers.id, user.id));

  await db.insert(adminSchema.adminAuditLogs).values({
    actorId: user.id,
    action: "admin.2fa.enabled",
    targetType: "admin_user",
    targetId: user.id,
  });

  return NextResponse.json({ ok: true, totpEnabled: true });
}
