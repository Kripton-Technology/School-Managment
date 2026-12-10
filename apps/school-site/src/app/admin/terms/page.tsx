import { asc, desc } from "drizzle-orm";
import { createSchoolDb, schoolSchema } from "@sms/shared";
import { requireSchoolRole } from "@/lib/auth-guards";
import { getCachedSchoolProfile } from "@/lib/school-profile";
import { TermsManager } from "@/components/terms-manager";

export default async function SchoolAdminTermsPage() {
  const session = await requireSchoolRole(["school_admin", "head_teacher"]);
  const profile = await getCachedSchoolProfile();
  const db = createSchoolDb();

  const [academicYears, terms] = await Promise.all([
    db
      .select()
      .from(schoolSchema.academicYears)
      .orderBy(desc(schoolSchema.academicYears.createdAt)),
    db
      .select()
      .from(schoolSchema.terms)
      .orderBy(asc(schoolSchema.terms.termNumber), desc(schoolSchema.terms.createdAt)),
  ]);

  return (
    <TermsManager
      schoolName={profile.name}
      userName={session.user.name || "School Admin"}
      collectionMode={profile.collectionMode}
      initialYears={academicYears}
      initialTerms={terms}
    />
  );
}
