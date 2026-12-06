import { NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { z } from "zod";
import { createSchoolDb, schoolSchema } from "@sms/shared";
import { requireSchoolApiRole } from "@/lib/auth-guards";

const createHomeworkSchema = z.object({
  classId: z.string().uuid(),
  subjectId: z.string().uuid(),
  title: z.string().min(2),
  description: z.string().optional().default(""),
  dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  attachmentUrl: z.string().optional().nullable(),
  createAssessment: z.boolean().optional().default(true),
  maxMark: z.number().int().min(1).max(1000).optional().default(20),
});

export async function GET() {
  const guard = await requireSchoolApiRole([
    "teacher",
    "class_teacher",
    "school_admin",
    "head_teacher",
  ]);
  if (!guard.ok) return guard.response;

  const db = createSchoolDb();
  const assignments = await db
    .select()
    .from(schoolSchema.homeworkAssignments)
    .orderBy(desc(schoolSchema.homeworkAssignments.dueDate))
    .limit(50);

  return NextResponse.json({ assignments });
}

export async function POST(request: Request) {
  const guard = await requireSchoolApiRole([
    "teacher",
    "class_teacher",
    "school_admin",
    "head_teacher",
  ]);
  if (!guard.ok) return guard.response;

  const body = await request.json();
  const parsed = createHomeworkSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid homework" },
      { status: 400 }
    );
  }

  const db = createSchoolDb();
  const [currentTerm] = await db
    .select()
    .from(schoolSchema.terms)
    .where(eq(schoolSchema.terms.isCurrent, true))
    .limit(1);

  if (!currentTerm) {
    return NextResponse.json(
      { error: "No active term found" },
      { status: 400 }
    );
  }

  const [created] = await db
    .insert(schoolSchema.homeworkAssignments)
    .values({
      classId: parsed.data.classId,
      subjectId: parsed.data.subjectId,
      termId: currentTerm.id,
      teacherId: guard.session.user.id,
      title: parsed.data.title.trim(),
      description: parsed.data.description.trim() || null,
      dueDate: parsed.data.dueDate,
      attachmentUrl: parsed.data.attachmentUrl || null,
    })
    .returning();

  if (parsed.data.createAssessment) {
    await db.insert(schoolSchema.assessments).values({
      classId: parsed.data.classId,
      subjectId: parsed.data.subjectId,
      termId: currentTerm.id,
      teacherId: guard.session.user.id,
      type: "homework",
      title: parsed.data.title.trim(),
      date: new Date().toISOString().slice(0, 10),
      maxMark: parsed.data.maxMark,
      isVisible: true,
      homeworkId: created.id,
    });
  }

  return NextResponse.json({ assignment: created }, { status: 201 });
}

export async function DELETE(request: Request) {
  const guard = await requireSchoolApiRole([
    "teacher",
    "class_teacher",
    "school_admin",
    "head_teacher",
  ]);
  if (!guard.ok) return guard.response;

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id") || "";
  if (!id) {
    return NextResponse.json({ error: "Missing assignment ID" }, { status: 400 });
  }

  const db = createSchoolDb();
  await db
    .delete(schoolSchema.homeworkAssignments)
    .where(eq(schoolSchema.homeworkAssignments.id, id));

  return NextResponse.json({ ok: true });
}
