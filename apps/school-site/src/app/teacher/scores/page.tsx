import { createSchoolDb } from "@sms/shared";
import { requireSchoolRole } from "@/lib/auth-guards";
import { getCachedSchoolProfile } from "@/lib/school-profile";
import { getTeacherAssignments } from "@/lib/teacher-assignments";
import { TeacherScores } from "@/components/teacher-scores";

export default async function TeacherScoresPage({
  searchParams,
}: {
  searchParams: Promise<{ classId?: string; subjectId?: string }>;
}) {
  const session = await requireSchoolRole([
    "teacher",
    "class_teacher",
    "school_admin",
    "head_teacher",
  ]);
  const profile = await getCachedSchoolProfile();
  const db = createSchoolDb();
  const params = await searchParams;

  const assignments = await getTeacherAssignments(
    db,
    session.user.id,
    session.user.role
  );

  return (
    <TeacherScores
      schoolName={profile.name}
      userName={session.user.name || "Teacher"}
      classes={assignments.classes}
      subjects={assignments.subjects}
      allocations={assignments.allocations}
      initialClassId={params.classId}
      initialSubjectId={params.subjectId}
    />
  );
}
