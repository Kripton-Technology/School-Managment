import { asc, inArray } from "drizzle-orm";
import { createSchoolDb, schoolSchema } from "@sms/shared";
import { requireSchoolRole } from "@/lib/auth-guards";
import { getCachedSchoolProfile } from "@/lib/school-profile";
import { ClassesManager } from "@/components/classes-manager";

export default async function SchoolAdminClassesPage() {
  const session = await requireSchoolRole(["school_admin", "head_teacher"]);
  const profile = await getCachedSchoolProfile();
  const db = createSchoolDb();

  const [classes, subjects, allocations, teachers, studentRows] = await Promise.all([
    db.select().from(schoolSchema.classes).orderBy(asc(schoolSchema.classes.name)),
    db.select().from(schoolSchema.subjects).orderBy(asc(schoolSchema.subjects.name)),
    db.select().from(schoolSchema.classSubjects),
    db
      .select({ id: schoolSchema.users.id, name: schoolSchema.users.name })
      .from(schoolSchema.users)
      .where(inArray(schoolSchema.users.role, ["teacher", "class_teacher"]))
      .orderBy(asc(schoolSchema.users.name)),
    db.select({ classId: schoolSchema.students.classId }).from(schoolSchema.students),
  ]);

  const studentCounts: Record<string, number> = {};
  for (const s of studentRows) {
    if (s.classId) {
      studentCounts[s.classId] = (studentCounts[s.classId] ?? 0) + 1;
    }
  }

  return (
    <ClassesManager
      schoolName={profile.name}
      userName={session.user.name || "School Admin"}
      initialClasses={classes}
      initialSubjects={subjects}
      initialAllocations={allocations}
      teachers={teachers}
      studentCounts={studentCounts}
    />
  );
}
