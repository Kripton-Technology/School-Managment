import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { createSchoolDb, schoolSchema } from "@sms/shared";
import { auth } from "@/auth";

const changeSchema = z.object({
  currentSecret: z.string().min(1, "Current password or PIN is required"),
  newSecret: z.string().min(6, "New password or PIN must be at least 6 characters"),
});

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const parsed = changeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid input" },
      { status: 400 }
    );
  }

  const db = createSchoolDb();
  const newHash = await bcrypt.hash(parsed.data.newSecret, 12);

  if (session.user.userType === "student") {
    const [student] = await db
      .select()
      .from(schoolSchema.students)
      .where(eq(schoolSchema.students.id, session.user.id))
      .limit(1);

    if (!student) {
      return NextResponse.json({ error: "Account not found" }, { status: 404 });
    }

    const ok = await bcrypt.compare(parsed.data.currentSecret, student.pinHash);
    if (!ok) {
      return NextResponse.json(
        { error: "Current PIN is incorrect" },
        { status: 400 }
      );
    }

    await db
      .update(schoolSchema.students)
      .set({
        pinHash: newHash,
        mustChangePin: false,
        sessionVersion: student.sessionVersion + 1,
        updatedAt: new Date(),
      })
      .where(eq(schoolSchema.students.id, student.id));

    return NextResponse.json({ ok: true });
  }

  const [user] = await db
    .select()
    .from(schoolSchema.users)
    .where(eq(schoolSchema.users.id, session.user.id))
    .limit(1);

  if (!user) {
    return NextResponse.json({ error: "Account not found" }, { status: 404 });
  }

  const ok = await bcrypt.compare(parsed.data.currentSecret, user.passwordHash);
  if (!ok) {
    return NextResponse.json(
      { error: "Current password is incorrect" },
      { status: 400 }
    );
  }

  await db
    .update(schoolSchema.users)
    .set({
      passwordHash: newHash,
      mustChangePassword: false,
      sessionVersion: user.sessionVersion + 1,
      updatedAt: new Date(),
    })
    .where(eq(schoolSchema.users.id, user.id));

  return NextResponse.json({ ok: true });
}
