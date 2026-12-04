import { asc } from "drizzle-orm";
import { createSchoolDb, schoolSchema } from "@sms/shared";
import { requireSchoolRole } from "@/lib/auth-guards";
import { getCachedSchoolProfile } from "@/lib/school-profile";
import { TeacherAttendance } from "@/components/teacher-attendance";

export default async function TeacherAttendancePage() {
  const session = await requireSchoolRole([
    "teacher",
    "class_teacher",
    "school_admin",
    "head_teacher",
  ]);
  const profile = await getCachedSchoolProfile();
  const db = createSchoolDb();
  const classes = await db
    .select({ id: schoolSchema.classes.id, name: schoolSchema.classes.name })
    .from(schoolSchema.classes)
    .orderBy(asc(schoolSchema.classes.name));

  return (
    <TeacherAttendance
      schoolName={profile.name}
      userName={session.user.name || "Teacher"}
      classes={classes}
    />
  );
}
