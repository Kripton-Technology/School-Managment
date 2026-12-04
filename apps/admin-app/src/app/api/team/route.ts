import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { createAdminDb, adminSchema } from "@sms/shared";
import { requireAdminApiRole } from "@/lib/auth-guards";

const inviteSchema = z.object({
  email: z.string().email(),
  name: z.string().min(2),
  role: z.enum(["owner", "finance", "support"]),
  temporaryPassword: z.string().min(10),
});

const toggleSchema = z.object({
  userId: z.string().uuid(),
  isActive: z.boolean(),
});

export async function POST(request: Request) {
  const guard = await requireAdminApiRole(["owner"]);
  if (!guard.ok) return guard.response;

  const body = await request.json();
  const parsed = inviteSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid team member" },
      { status: 400 }
    );
  }

  const db = createAdminDb();
  const passwordHash = await bcrypt.hash(parsed.data.temporaryPassword, 12);

  const [created] = await db
    .insert(adminSchema.adminUsers)
    .values({
      email: parsed.data.email.trim().toLowerCase(),
      name: parsed.data.name.trim(),
      role: parsed.data.role,
      passwordHash,
      isActive: true,
    })
    .returning({
      id: adminSchema.adminUsers.id,
      email: adminSchema.adminUsers.email,
      name: adminSchema.adminUsers.name,
      role: adminSchema.adminUsers.role,
    });

  await db.insert(adminSchema.adminAuditLogs).values({
    actorId: guard.session.user.id,
    action: "admin.team.invited",
    targetType: "admin_user",
    targetId: created.id,
    details: { role: created.role },
  });

  return NextResponse.json({ user: created }, { status: 201 });
}

export async function PATCH(request: Request) {
  const guard = await requireAdminApiRole(["owner"]);
  if (!guard.ok) return guard.response;

  const body = await request.json();
  const parsed = toggleSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const db = createAdminDb();
  const [user] = await db
    .select()
    .from(adminSchema.adminUsers)
    .where(eq(adminSchema.adminUsers.id, parsed.data.userId))
    .limit(1);

  if (!user) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  await db
    .update(adminSchema.adminUsers)
    .set({
      isActive: parsed.data.isActive,
      sessionVersion: user.sessionVersion + 1,
      updatedAt: new Date(),
    })
    .where(eq(adminSchema.adminUsers.id, user.id));

  return NextResponse.json({ ok: true });
}
