import { asc, eq } from "drizzle-orm";
import { type SchoolDb, schoolSchema } from "@sms/shared";

export interface TeacherAllocation {
  classId: string;
  className: string;
  subjectId: string;
  subjectName: string;
}

export interface TeacherAssignmentsResult {
  classes: Array<{ id: string; name: string }>;
  subjects: Array<{ id: string; name: string }>;
  allocations: TeacherAllocation[];
  classTeacherClassIds: string[];
}

export async function getTeacherAssignments(
  db: SchoolDb,
  userId: string,
  role: string
): Promise<TeacherAssignmentsResult> {
  const [allClasses, allSubjects, allAllocations] = await Promise.all([
    db.select().from(schoolSchema.classes).orderBy(asc(schoolSchema.classes.name)),
    db.select().from(schoolSchema.subjects).orderBy(asc(schoolSchema.subjects.name)),
    db.select().from(schoolSchema.classSubjects),
  ]);

  if (role === "school_admin" || role === "head_teacher") {
    const classMap = new Map(allClasses.map((c) => [c.id, c.name]));
    const subjectMap = new Map(allSubjects.map((s) => [s.id, s.name]));
    return {
      classes: allClasses.map((c) => ({ id: c.id, name: c.name })),
      subjects: allSubjects.map((s) => ({ id: s.id, name: s.name })),
      allocations: allAllocations.map((a) => ({
        classId: a.classId,
        className: classMap.get(a.classId) || "-",
        subjectId: a.subjectId,
        subjectName: subjectMap.get(a.subjectId) || "-",
      })),
      classTeacherClassIds: allClasses.map((c) => c.id),
    };
  }

  const classMap = new Map(allClasses.map((c) => [c.id, c.name]));
  const subjectMap = new Map(allSubjects.map((s) => [s.id, s.name]));

  const myAllocations = allAllocations.filter((a) => a.teacherId === userId);
  const classTeacherClassIds = allClasses
    .filter((c) => c.classTeacherId === userId)
    .map((c) => c.id);

  const allowedClassIds = new Set<string>([
    ...myAllocations.map((a) => a.classId),
    ...classTeacherClassIds,
  ]);
  const allowedSubjectIds = new Set<string>(
    myAllocations.map((a) => a.subjectId)
  );

  return {
    classes: allClasses
      .filter((c) => allowedClassIds.has(c.id))
      .map((c) => ({ id: c.id, name: c.name })),
    subjects: allSubjects
      .filter((s) => allowedSubjectIds.has(s.id))
      .map((s) => ({ id: s.id, name: s.name })),
    allocations: myAllocations.map((a) => ({
      classId: a.classId,
      className: classMap.get(a.classId) || "-",
      subjectId: a.subjectId,
      subjectName: subjectMap.get(a.subjectId) || "-",
    })),
    classTeacherClassIds,
  };
}
