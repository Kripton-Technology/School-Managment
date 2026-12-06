import { asc } from "drizzle-orm";
import { createSchoolDb, schoolSchema } from "@sms/shared";
import { requireSchoolRole } from "@/lib/auth-guards";
import { getCachedSchoolProfile } from "@/lib/school-profile";
import { StudentsManager } from "@/components/students-manager";

export default async function SchoolAdminStudentsPage() {
  const session = await requireSchoolRole(["school_admin", "head_teacher"]);
  const profile = await getCachedSchoolProfile();
  const db = createSchoolDb();

  const classes = await db
    .select({ id: schoolSchema.classes.id, name: schoolSchema.classes.name })
    .from(schoolSchema.classes)
    .orderBy(asc(schoolSchema.classes.name));

  const students = await db
    .select({
      id: schoolSchema.students.id,
      studentNumber: schoolSchema.students.studentNumber,
      firstName: schoolSchema.students.firstName,
      lastName: schoolSchema.students.lastName,
      gender: schoolSchema.students.gender,
      classId: schoolSchema.students.classId,
      isActive: schoolSchema.students.isActive,
      pinUsed: schoolSchema.students.pinUsed,
      lastLoginAt: schoolSchema.students.lastLoginAt,
    })
    .from(schoolSchema.students)
    .orderBy(
      asc(schoolSchema.students.lastName),
      asc(schoolSchema.students.firstName)
    )
    .limit(25);

  return (
    <StudentsManager
      schoolName={profile.name}
      userName={session.user.name || "School Admin"}
      initialStudents={students.map((s) => ({
        ...s,
        lastLoginAt: s.lastLoginAt ? s.lastLoginAt.toISOString() : null,
      }))}
      classes={classes}
    />
  );
}
