import { NextResponse } from "next/server";
import { and, asc, eq } from "drizzle-orm";
import { createSchoolDb, schoolSchema } from "@sms/shared";
import { requireSchoolApiRole } from "@/lib/auth-guards";

export async function GET(request: Request) {
  const guard = await requireSchoolApiRole(["school_admin", "head_teacher"]);
  if (!guard.ok) return guard.response;

  const { searchParams } = new URL(request.url);
  const classId = searchParams.get("classId") || "";
  const date =
    searchParams.get("date") || new Date().toISOString().slice(0, 10);

  const db = createSchoolDb();
  const conditions = [eq(schoolSchema.attendanceRecords.date, date)];
  if (classId) {
    conditions.push(eq(schoolSchema.attendanceRecords.classId, classId));
  }

  const [records, students, classes] = await Promise.all([
    db
      .select({
        id: schoolSchema.attendanceRecords.id,
        studentId: schoolSchema.attendanceRecords.studentId,
        classId: schoolSchema.attendanceRecords.classId,
        status: schoolSchema.attendanceRecords.status,
        createdAt: schoolSchema.attendanceRecords.createdAt,
      })
      .from(schoolSchema.attendanceRecords)
      .where(and(...conditions)),
    db
      .select({
        id: schoolSchema.students.id,
        studentNumber: schoolSchema.students.studentNumber,
        firstName: schoolSchema.students.firstName,
        lastName: schoolSchema.students.lastName,
      })
      .from(schoolSchema.students),
    db
      .select({ id: schoolSchema.classes.id, name: schoolSchema.classes.name })
      .from(schoolSchema.classes)
      .orderBy(asc(schoolSchema.classes.name)),
  ]);

  const studentMap = new Map(students.map((s) => [s.id, s]));
  const classMap = new Map(classes.map((c) => [c.id, c.name]));

  const rows = records.map((r) => {
    const stu = studentMap.get(r.studentId);
    return {
      id: r.id,
      studentNumber: stu?.studentNumber || "-",
      studentName: stu ? `${stu.firstName} ${stu.lastName}` : "Student",
      className: classMap.get(r.classId) || "-",
      status: r.status,
      markedAt: r.createdAt.toISOString(),
    };
  });

  return NextResponse.json({ rows, date });
}
