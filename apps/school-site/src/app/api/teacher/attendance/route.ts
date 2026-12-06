import { NextResponse } from "next/server";
import { and, asc, eq } from "drizzle-orm";
import { z } from "zod";
import { createSchoolDb, schoolSchema } from "@sms/shared";
import { requireSchoolApiRole } from "@/lib/auth-guards";

const saveAttendanceSchema = z.object({
  classId: z.string().uuid(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  records: z.array(
    z.object({
      studentId: z.string().uuid(),
      status: z.enum(["present", "absent", "late", "excused"]),
    })
  ),
});

export async function GET(request: Request) {
  const guard = await requireSchoolApiRole([
    "teacher",
    "class_teacher",
    "school_admin",
    "head_teacher",
  ]);
  if (!guard.ok) return guard.response;

  const { searchParams } = new URL(request.url);
  const classId = searchParams.get("classId") || "";
  const date =
    searchParams.get("date") || new Date().toISOString().slice(0, 10);

  if (!classId) {
    return NextResponse.json({ students: [], existing: [] });
  }

  const db = createSchoolDb();
  const [students, existing] = await Promise.all([
    db
      .select({
        id: schoolSchema.students.id,
        studentNumber: schoolSchema.students.studentNumber,
        firstName: schoolSchema.students.firstName,
        lastName: schoolSchema.students.lastName,
      })
      .from(schoolSchema.students)
      .where(
        and(
          eq(schoolSchema.students.classId, classId),
          eq(schoolSchema.students.isActive, true)
        )
      )
      .orderBy(asc(schoolSchema.students.lastName)),
    db
      .select({
        studentId: schoolSchema.attendanceRecords.studentId,
        status: schoolSchema.attendanceRecords.status,
        createdAt: schoolSchema.attendanceRecords.createdAt,
      })
      .from(schoolSchema.attendanceRecords)
      .where(
        and(
          eq(schoolSchema.attendanceRecords.classId, classId),
          eq(schoolSchema.attendanceRecords.date, date)
        )
      ),
  ]);

  return NextResponse.json({ students, existing });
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
  const parsed = saveAttendanceSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid attendance payload" },
      { status: 400 }
    );
  }

  const todayIso = new Date().toISOString().slice(0, 10);
  if (parsed.data.date !== todayIso) {
    return NextResponse.json(
      { error: "Attendance can only be taken for today's date." },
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
      { error: "No active term configured" },
      { status: 400 }
    );
  }

  for (const rec of parsed.data.records) {
    await db
      .insert(schoolSchema.attendanceRecords)
      .values({
        studentId: rec.studentId,
        classId: parsed.data.classId,
        termId: currentTerm.id,
        date: parsed.data.date,
        status: rec.status,
        markedByUserId: guard.session.user.id,
      })
      .onConflictDoUpdate({
        target: [
          schoolSchema.attendanceRecords.studentId,
          schoolSchema.attendanceRecords.date,
        ],
        set: {
          status: rec.status,
          markedByUserId: guard.session.user.id,
        },
      });
  }

  return NextResponse.json({ ok: true, count: parsed.data.records.length });
}
