import { eq } from "drizzle-orm";
import { createSchoolDb, schoolSchema } from "@sms/shared";
import { requireSchoolRole } from "@/lib/auth-guards";
import { getCachedSchoolProfile } from "@/lib/school-profile";
import { getStudentPortalData } from "@/lib/portal-data";
import { StudentHomeworkClient } from "@/components/student-homework-client";

export default async function StudentHomeworkPage() {
  const session = await requireSchoolRole(["student"]);
  const profile = await getCachedSchoolProfile();
  const db = createSchoolDb();
  const data = await getStudentPortalData(db, session.user.id);

  if (!data) return null;

  const submissions = await db
    .select({
      assignmentId: schoolSchema.homeworkSubmissions.assignmentId,
      note: schoolSchema.homeworkSubmissions.note,
    })
    .from(schoolSchema.homeworkSubmissions)
    .where(eq(schoolSchema.homeworkSubmissions.studentId, session.user.id));

  const statusMap: Record<string, "working" | "submitted"> = {};
  for (const s of submissions) {
    statusMap[s.assignmentId] = s.note === "submitted" ? "submitted" : "working";
  }

  return (
    <StudentHomeworkClient
      schoolName={profile.name}
      userName={`${data.student.firstName} ${data.student.lastName}`}
      homework={data.homework}
      statusMap={statusMap}
    />
  );
}
