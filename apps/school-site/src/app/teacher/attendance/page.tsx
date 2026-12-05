import { requireSchoolRole } from "@/lib/auth-guards";
import { getCachedSchoolProfile } from "@/lib/school-profile";
import { getTeacherAssignments } from "@/lib/teacher-assignments";
import { createSchoolDb } from "@sms/shared";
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
  const assignments = await getTeacherAssignments(
    db,
    session.user.id,
    session.user.role
  );

  return (
    <TeacherAttendance
      schoolName={profile.name}
      userName={session.user.name || "Teacher"}
      classes={assignments.classes}
    />
  );
}
