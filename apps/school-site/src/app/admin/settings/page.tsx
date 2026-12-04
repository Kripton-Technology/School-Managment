import { createSchoolDb, schoolSchema } from "@sms/shared";
import { requireSchoolRole } from "@/lib/auth-guards";
import { getCachedSchoolProfile } from "@/lib/school-profile";
import { SchoolSettingsForm } from "@/components/school-settings-form";

export default async function SchoolAdminSettingsPage() {
  const session = await requireSchoolRole(["school_admin", "head_teacher"]);
  const profile = await getCachedSchoolProfile();
  const db = createSchoolDb();
  const [settings] = await db.select().from(schoolSchema.schoolSettings).limit(1);

  return (
    <SchoolSettingsForm
      schoolName={profile.name}
      userName={session.user.name || "School Admin"}
      initial={{
        classScoreWeight: settings?.classScoreWeight ?? 30,
        examScoreWeight: settings?.examScoreWeight ?? 70,
        showClassTests: settings?.showClassTests ?? true,
        showClassAverage: settings?.showClassAverage ?? true,
        showPositionTrend: settings?.showPositionTrend ?? true,
        scoreEditWindowHours: settings?.scoreEditWindowHours ?? 48,
      }}
    />
  );
}
