import { NextResponse } from "next/server";
import { asc, eq } from "drizzle-orm";
import { z } from "zod";
import { createSchoolDb, schoolSchema } from "@sms/shared";
import { requireSchoolApiRole } from "@/lib/auth-guards";

const createClassSchema = z.object({
  action: z.literal("create_class"),
  name: z.string().min(1),
  stream: z.string().optional(),
  level: z.string().optional(),
  classTeacherId: z.string().uuid().optional().nullable(),
});

const bulkClassesSchema = z.object({
  action: z.literal("bulk_classes"),
  namesCsv: z.string().min(1),
});

const createSubjectSchema = z.object({
  action: z.literal("create_subject"),
  name: z.string().min(1),
  code: z.string().optional(),
});

const assignSubjectSchema = z.object({
  action: z.literal("assign_subject"),
  classId: z.string().uuid(),
  subjectId: z.string().uuid(),
  teacherId: z.string().uuid().optional().nullable(),
});

export async function GET() {
  const guard = await requireSchoolApiRole(["school_admin", "head_teacher"]);
  if (!guard.ok) return guard.response;

  const db = createSchoolDb();
  const [classes, subjects, allocations] = await Promise.all([
    db.select().from(schoolSchema.classes).orderBy(asc(schoolSchema.classes.name)),
    db.select().from(schoolSchema.subjects).orderBy(asc(schoolSchema.subjects.name)),
    db.select().from(schoolSchema.classSubjects),
  ]);

  return NextResponse.json({ classes, subjects, allocations });
}

export async function POST(request: Request) {
  const guard = await requireSchoolApiRole(["school_admin", "head_teacher"]);
  if (!guard.ok) return guard.response;

  const body = await request.json();
  const db = createSchoolDb();

  if (body.action === "create_class") {
    const parsed = createClassSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid class data" }, { status: 400 });
    }
    const [created] = await db
      .insert(schoolSchema.classes)
      .values({
        name: parsed.data.name.trim(),
        stream: parsed.data.stream?.trim() || null,
        level: parsed.data.level?.trim() || null,
        classTeacherId: parsed.data.classTeacherId || null,
      })
      .onConflictDoNothing()
      .returning();

    return NextResponse.json({ class: created }, { status: 201 });
  }

  if (body.action === "bulk_classes") {
    const parsed = bulkClassesSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Enter class names" }, { status: 400 });
    }
    const names = parsed.data.namesCsv
      .split(/[,\n]/)
      .map((s) => s.trim())
      .filter(Boolean);

    for (const name of names) {
      await db
        .insert(schoolSchema.classes)
        .values({ name })
        .onConflictDoNothing();
    }
    return NextResponse.json({ ok: true, count: names.length }, { status: 201 });
  }

  if (body.action === "create_subject") {
    const parsed = createSubjectSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid subject data" }, { status: 400 });
    }
    const [created] = await db
      .insert(schoolSchema.subjects)
      .values({
        name: parsed.data.name.trim(),
        code: parsed.data.code?.trim() || null,
      })
      .onConflictDoNothing()
      .returning();
    return NextResponse.json({ subject: created }, { status: 201 });
  }

  if (body.action === "assign_subject") {
    const parsed = assignSubjectSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid assignment" }, { status: 400 });
    }
    await db
      .insert(schoolSchema.classSubjects)
      .values({
        classId: parsed.data.classId,
        subjectId: parsed.data.subjectId,
        teacherId: parsed.data.teacherId || null,
      })
      .onConflictDoUpdate({
        target: [
          schoolSchema.classSubjects.classId,
          schoolSchema.classSubjects.subjectId,
        ],
        set: { teacherId: parsed.data.teacherId || null },
      });

    return NextResponse.json({ ok: true });
  }

  if (body.action === "set_class_teacher") {
    const classId = String(body.classId || "");
    const teacherId = body.teacherId ? String(body.teacherId) : null;
    await db
      .update(schoolSchema.classes)
      .set({ classTeacherId: teacherId })
      .where(eq(schoolSchema.classes.id, classId));
    return NextResponse.json({ ok: true });
  }

  if (body.action === "delete_class") {
    const classId = String(body.classId || "");
    await db
      .delete(schoolSchema.classes)
      .where(eq(schoolSchema.classes.id, classId));
    return NextResponse.json({ ok: true });
  }

  if (body.action === "delete_allocation") {
    const allocationId = String(body.allocationId || "");
    await db
      .delete(schoolSchema.classSubjects)
      .where(eq(schoolSchema.classSubjects.id, allocationId));
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Invalid action" }, { status: 400 });
}
