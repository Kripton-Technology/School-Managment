import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { asc, eq, inArray } from "drizzle-orm";
import { z } from "zod";
import {
  createSchoolDb,
  schoolSchema,
  getEmailProvider,
  getSmsProvider,
  normalizeGhanaPhone,
} from "@sms/shared";
import { requireSchoolApiRole } from "@/lib/auth-guards";

const STAFF_ROLES = [
  "school_admin",
  "head_teacher",
  "teacher",
  "class_teacher",
  "accountant",
] as const;

const createStaffSchema = z.object({
  name: z.string().min(2),
  email: z.string().email().optional().or(z.literal("")),
  phone: z.string().min(9),
  role: z.enum(STAFF_ROLES),
  temporaryPassword: z.string().min(6),
});

const toggleStaffSchema = z.object({
  userId: z.string().uuid(),
  isActive: z.boolean(),
});

export async function GET() {
  const guard = await requireSchoolApiRole(["school_admin", "head_teacher"]);
  if (!guard.ok) return guard.response;

  const db = createSchoolDb();
  const staff = await db
    .select({
      id: schoolSchema.users.id,
      name: schoolSchema.users.name,
      email: schoolSchema.users.email,
      phone: schoolSchema.users.phone,
      role: schoolSchema.users.role,
      isActive: schoolSchema.users.isActive,
    })
    .from(schoolSchema.users)
    .where(inArray(schoolSchema.users.role, [...STAFF_ROLES]))
    .orderBy(asc(schoolSchema.users.name));

  return NextResponse.json({ staff });
}

export async function POST(request: Request) {
  const guard = await requireSchoolApiRole(["school_admin"]);
  if (!guard.ok) return guard.response;

  const body = await request.json();
  const parsed = createStaffSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid staff details" },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const phone = normalizeGhanaPhone(d.phone);
  if (!phone) {
    return NextResponse.json(
      { error: "Enter a valid Ghana phone number" },
      { status: 400 }
    );
  }

  const db = createSchoolDb();
  const passwordHash = await bcrypt.hash(d.temporaryPassword, 12);

  const [created] = await db
    .insert(schoolSchema.users)
    .values({
      name: d.name.trim(),
      email: d.email ? d.email.trim().toLowerCase() : null,
      phone,
      passwordHash,
      role: d.role,
      isActive: true,
      mustChangePassword: true,
    })
    .returning({
      id: schoolSchema.users.id,
      name: schoolSchema.users.name,
      role: schoolSchema.users.role,
    });

  if (d.email) {
    await getEmailProvider().send({
      to: d.email,
      subject: "Your School Staff Account",
      text: `Hello ${d.name}, sign in with ${d.email} and temporary password ${d.temporaryPassword}.`,
    });
  }
  await getSmsProvider().send({
    to: phone,
    message: `Staff account ready. Login with ${phone} and temporary password ${d.temporaryPassword}.`,
  });

  return NextResponse.json({ staff: created }, { status: 201 });
}

export async function PATCH(request: Request) {
  const guard = await requireSchoolApiRole(["school_admin"]);
  if (!guard.ok) return guard.response;

  const body = await request.json();
  const parsed = toggleStaffSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const db = createSchoolDb();
  const [user] = await db
    .select()
    .from(schoolSchema.users)
    .where(eq(schoolSchema.users.id, parsed.data.userId))
    .limit(1);

  if (!user) {
    return NextResponse.json({ error: "Staff member not found" }, { status: 404 });
  }

  await db
    .update(schoolSchema.users)
    .set({
      isActive: parsed.data.isActive,
      sessionVersion: user.sessionVersion + 1,
      updatedAt: new Date(),
    })
    .where(eq(schoolSchema.users.id, user.id));

  return NextResponse.json({ ok: true });
}
