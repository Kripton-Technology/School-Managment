import { asc, eq } from "drizzle-orm";
import { createSchoolDb, schoolSchema } from "@sms/shared";
import { requireSchoolRole } from "@/lib/auth-guards";
import { getCachedSchoolProfile } from "@/lib/school-profile";
import { AdminResultsManager } from "@/components/admin-results-manager";

export default async function SchoolAdminResultsPage() {
  const session = await requireSchoolRole([
    "school_admin",
    "head_teacher",
    "accountant",
  ]);
  const profile = await getCachedSchoolProfile();
  const db = createSchoolDb();

  const [classes, [term], assessments] = await Promise.all([
    db
      .select({
        id: schoolSchema.classes.id,
        name: schoolSchema.classes.name,
        resultsPublished: schoolSchema.classes.resultsPublished,
        accessOpen: schoolSchema.classes.accessOpen,
      })
      .from(schoolSchema.classes)
      .orderBy(asc(schoolSchema.classes.name)),
    db
      .select()
      .from(schoolSchema.terms)
      .where(eq(schoolSchema.terms.isCurrent, true))
      .limit(1),
    db
      .select({
        classId: schoolSchema.assessments.classId,
        submittedForReview: schoolSchema.assessments.submittedForReview,
      })
      .from(schoolSchema.assessments),
  ]);

  const enrichedClasses = classes.map((c) => {
    const classAssessments = assessments.filter((a) => a.classId === c.id);
    const submittedCount = classAssessments.filter(
      (a) => a.submittedForReview
    ).length;
    return {
      ...c,
      assessmentCount: classAssessments.length,
      submittedCount,
    };
  });

  return (
    <AdminResultsManager
      schoolName={profile.name}
      userName={session.user.name || "School Admin"}
      termName={term?.name || "No active term"}
      hasActiveTerm={Boolean(term)}
      collectionMode={profile.collectionMode}
      termAccessOpen={Boolean(term?.accessOpen)}
      initialClasses={enrichedClasses}
    />
  );
}
