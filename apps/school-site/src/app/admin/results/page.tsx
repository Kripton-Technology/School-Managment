import { asc, eq } from "drizzle-orm";
import { createSchoolDb, schoolSchema } from "@sms/shared";
import { requireSchoolRole } from "@/lib/auth-guards";
import { getCachedSchoolProfile } from "@/lib/school-profile";
import { AdminResultsManager } from "@/components/admin-results-manager";

export default async function SchoolAdminResultsPage() {
  const session = await requireSchoolRole(["school_admin", "head_teacher"]);
  const profile = await getCachedSchoolProfile();
  const db = createSchoolDb();

  const [classes, [term]] = await Promise.all([
    db
      .select({
        id: schoolSchema.classes.id,
        name: schoolSchema.classes.name,
        resultsPublished: schoolSchema.classes.resultsPublished,
      })
      .from(schoolSchema.classes)
      .orderBy(asc(schoolSchema.classes.name)),
    db
      .select()
      .from(schoolSchema.terms)
      .where(eq(schoolSchema.terms.isCurrent, true))
      .limit(1),
  ]);

  return (
    <AdminResultsManager
      schoolName={profile.name}
      userName={session.user.name || "School Admin"}
      termName={term?.name || "Current Term"}
      initialClasses={classes}
    />
  );
}
