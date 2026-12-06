import { asc } from "drizzle-orm";
import { createSchoolDb, schoolSchema } from "@sms/shared";
import { requireSchoolRole } from "@/lib/auth-guards";
import { getCachedSchoolProfile } from "@/lib/school-profile";
import { AdminAttendanceClient } from "@/components/admin-attendance-client";

export default async function SchoolAdminAttendancePage() {
  const session = await requireSchoolRole(["school_admin", "head_teacher"]);
  const profile = await getCachedSchoolProfile();
  const db = createSchoolDb();

  const classes = await db
    .select({ id: schoolSchema.classes.id, name: schoolSchema.classes.name })
    .from(schoolSchema.classes)
    .orderBy(asc(schoolSchema.classes.name));

  return (
    <AdminAttendanceClient
      schoolName={profile.name}
      userName={session.user.name || "School Admin"}
      classes={classes}
    />
  );
}
