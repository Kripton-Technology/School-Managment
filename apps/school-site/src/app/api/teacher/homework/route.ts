import { NextResponse } from "next/server";
import { and, asc, desc, eq } from "drizzle-orm";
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

export async function GET(request: Request) {
  const guard = await requireSchoolApiRole([
    "teacher",
    "class_teacher",
    "school_admin",
    "head_teacher",
  ]);
  if (!guard.ok) return guard.response;

  const db = createSchoolDb();
  const { searchParams } = new URL(request.url);
  const assignmentId = searchParams.get("assignmentId");

  if (assignmentId) {
    const [assignment] = await db
      .select()
      .from(schoolSchema.homeworkAssignments)
      .where(eq(schoolSchema.homeworkAssignments.id, assignmentId))
      .limit(1);

    if (!assignment) {
      return NextResponse.json(
        { error: "Homework assignment not found" },
        { status: 404 }
      );
    }

    const students = await db
      .select({
        id: schoolSchema.students.id,
        firstName: schoolSchema.students.firstName,
        lastName: schoolSchema.students.lastName,
        studentIdNumber: schoolSchema.students.studentNumber,
      })
      .from(schoolSchema.students)
      .where(
        and(
          eq(schoolSchema.students.classId, assignment.classId),
          eq(schoolSchema.students.isActive, true)
        )
      )
      .orderBy(asc(schoolSchema.students.lastName), asc(schoolSchema.students.firstName));

    const submissions = await db
      .select({
        studentId: schoolSchema.homeworkSubmissions.studentId,
        note: schoolSchema.homeworkSubmissions.note,
        submittedAt: schoolSchema.homeworkSubmissions.submittedAt,
      })
      .from(schoolSchema.homeworkSubmissions)
      .where(eq(schoolSchema.homeworkSubmissions.assignmentId, assignmentId));

    const subMap = new Map(submissions.map((s) => [s.studentId, s]));

    return NextResponse.json({
      students: students.map((st) => {
        const sub = subMap.get(st.id);
        const status =
          sub?.note === "submitted"
            ? "submitted"
            : sub
              ? "working"
              : "pending";
        return {
          ...st,
          status,
          updatedAt: sub?.submittedAt ? sub.submittedAt.toISOString() : null,
        };
      }),
    });
  }

  const assignments = await db
    .select()
    .from(schoolSchema.homeworkAssignments)
    .orderBy(desc(schoolSchema.homeworkAssignments.dueDate))
    .limit(50);

  return NextResponse.json({ assignments });
}

const markSubmissionSchema = z.object({
  assignmentId: z.string().uuid(),
  studentId: z.string().uuid(),
  status: z.enum(["submitted", "working"]).optional().default("submitted"),
});

export async function PATCH(request: Request) {
  const guard = await requireSchoolApiRole([
    "teacher",
    "class_teacher",
    "school_admin",
    "head_teacher",
  ]);
  if (!guard.ok) return guard.response;

  const body = await request.json();
  const parsed = markSubmissionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid request" },
      { status: 400 }
    );
  }

  const db = createSchoolDb();
  await db
    .insert(schoolSchema.homeworkSubmissions)
    .values({
      assignmentId: parsed.data.assignmentId,
      studentId: parsed.data.studentId,
      note: parsed.data.status,
    })
    .onConflictDoUpdate({
      target: [
        schoolSchema.homeworkSubmissions.assignmentId,
        schoolSchema.homeworkSubmissions.studentId,
      ],
      set: {
        note: parsed.data.status,
        submittedAt: new Date(),
      },
    });

  return NextResponse.json({ ok: true, status: parsed.data.status });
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
