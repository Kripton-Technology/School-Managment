import { asc, inArray } from "drizzle-orm";
import { createSchoolDb, schoolSchema } from "@sms/shared";
import { requireSchoolRole } from "@/lib/auth-guards";
import { getCachedSchoolProfile } from "@/lib/school-profile";
import { TimetableManager } from "@/components/timetable-manager";

export default async function SchoolAdminTimetablePage() {
  const session = await requireSchoolRole(["school_admin", "head_teacher"]);
  const profile = await getCachedSchoolProfile();
  const db = createSchoolDb();

  const [slots, classes, subjects, teachers] = await Promise.all([
    db
      .select()
      .from(schoolSchema.timetableSlots)
      .orderBy(
        asc(schoolSchema.timetableSlots.dayOfWeek),
        asc(schoolSchema.timetableSlots.startTime)
      ),
    db.select().from(schoolSchema.classes).orderBy(asc(schoolSchema.classes.name)),
    db.select().from(schoolSchema.subjects).orderBy(asc(schoolSchema.subjects.name)),
    db
      .select({ id: schoolSchema.users.id, name: schoolSchema.users.name })
      .from(schoolSchema.users)
      .where(inArray(schoolSchema.users.role, ["teacher", "class_teacher"])),
  ]);

  return (
    <TimetableManager
      schoolName={profile.name}
      userName={session.user.name || "School Admin"}
      classes={classes}
      subjects={subjects}
      teachers={teachers}
      initialSlots={slots}
    />
  );
}
