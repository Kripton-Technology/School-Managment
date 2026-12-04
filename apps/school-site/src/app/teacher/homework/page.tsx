import { asc, desc } from "drizzle-orm";
import { createSchoolDb, schoolSchema } from "@sms/shared";
import { requireSchoolRole } from "@/lib/auth-guards";
import { getCachedSchoolProfile } from "@/lib/school-profile";
import { TeacherHomework } from "@/components/teacher-homework";

export default async function TeacherHomeworkPage() {
  const session = await requireSchoolRole([
    "teacher",
    "class_teacher",
    "school_admin",
    "head_teacher",
  ]);
  const profile = await getCachedSchoolProfile();
  const db = createSchoolDb();

  const [classes, subjects, assignments] = await Promise.all([
    db
      .select({ id: schoolSchema.classes.id, name: schoolSchema.classes.name })
      .from(schoolSchema.classes)
      .orderBy(asc(schoolSchema.classes.name)),
    db
      .select({ id: schoolSchema.subjects.id, name: schoolSchema.subjects.name })
      .from(schoolSchema.subjects)
      .orderBy(asc(schoolSchema.subjects.name)),
    db
      .select({
        id: schoolSchema.homeworkAssignments.id,
        title: schoolSchema.homeworkAssignments.title,
        classId: schoolSchema.homeworkAssignments.classId,
        subjectId: schoolSchema.homeworkAssignments.subjectId,
        dueDate: schoolSchema.homeworkAssignments.dueDate,
      })
      .from(schoolSchema.homeworkAssignments)
      .orderBy(desc(schoolSchema.homeworkAssignments.dueDate))
      .limit(50),
  ]);

  return (
    <TeacherHomework
      schoolName={profile.name}
      userName={session.user.name || "Teacher"}
      classes={classes}
      subjects={subjects}
      initialAssignments={assignments}
    />
  );
}
