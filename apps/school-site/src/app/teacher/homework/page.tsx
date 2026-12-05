import { desc, inArray } from "drizzle-orm";
import { createSchoolDb, schoolSchema } from "@sms/shared";
import { requireSchoolRole } from "@/lib/auth-guards";
import { getCachedSchoolProfile } from "@/lib/school-profile";
import { getTeacherAssignments } from "@/lib/teacher-assignments";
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

  const assignments = await getTeacherAssignments(
    db,
    session.user.id,
    session.user.role
  );

  const classIds = assignments.classes.map((c) => c.id);
  const hwRows =
    classIds.length > 0
      ? await db
          .select({
            id: schoolSchema.homeworkAssignments.id,
            title: schoolSchema.homeworkAssignments.title,
            description: schoolSchema.homeworkAssignments.description,
            classId: schoolSchema.homeworkAssignments.classId,
            subjectId: schoolSchema.homeworkAssignments.subjectId,
            dueDate: schoolSchema.homeworkAssignments.dueDate,
            attachmentUrl: schoolSchema.homeworkAssignments.attachmentUrl,
          })
          .from(schoolSchema.homeworkAssignments)
          .where(inArray(schoolSchema.homeworkAssignments.classId, classIds))
          .orderBy(desc(schoolSchema.homeworkAssignments.dueDate))
          .limit(50)
      : [];

  return (
    <TeacherHomework
      schoolName={profile.name}
      userName={session.user.name || "Teacher"}
      classes={assignments.classes}
      subjects={assignments.subjects}
      initialAssignments={hwRows}
    />
  );
}
