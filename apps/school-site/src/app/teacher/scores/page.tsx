import { asc } from "drizzle-orm";
import { createSchoolDb, schoolSchema } from "@sms/shared";
import { requireSchoolRole } from "@/lib/auth-guards";
import { getCachedSchoolProfile } from "@/lib/school-profile";
import { TeacherScores } from "@/components/teacher-scores";

export default async function TeacherScoresPage() {
  const session = await requireSchoolRole([
    "teacher",
    "class_teacher",
    "school_admin",
    "head_teacher",
  ]);
  const profile = await getCachedSchoolProfile();
  const db = createSchoolDb();

  const [classes, subjects] = await Promise.all([
    db
      .select({ id: schoolSchema.classes.id, name: schoolSchema.classes.name })
      .from(schoolSchema.classes)
      .orderBy(asc(schoolSchema.classes.name)),
    db
      .select({ id: schoolSchema.subjects.id, name: schoolSchema.subjects.name })
      .from(schoolSchema.subjects)
      .orderBy(asc(schoolSchema.subjects.name)),
  ]);

  return (
    <TeacherScores
      schoolName={profile.name}
      userName={session.user.name || "Teacher"}
      classes={classes}
      subjects={subjects}
    />
  );
}
