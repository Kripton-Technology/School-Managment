import { desc } from "drizzle-orm";
import { createSchoolDb, schoolSchema } from "@sms/shared";
import { requireSchoolRole } from "@/lib/auth-guards";
import { getCachedSchoolProfile } from "@/lib/school-profile";
import { StudentImportFlow } from "@/components/student-import-flow";

export default async function SchoolAdminStudentImportPage() {
  const session = await requireSchoolRole(["school_admin"]);
  const profile = await getCachedSchoolProfile();
  const db = createSchoolDb();

  const jobs = await db
    .select()
    .from(schoolSchema.importJobs)
    .orderBy(desc(schoolSchema.importJobs.createdAt))
    .limit(20);

  return (
    <StudentImportFlow
      schoolName={profile.name}
      userName={session.user.name || "School Admin"}
      initialJobs={jobs.map((j) => ({
        id: j.id,
        fileName: j.fileName,
        uploadedByName: j.uploadedByName,
        totalRows: j.totalRows,
        createdCount: j.createdCount,
        updatedCount: j.updatedCount,
        errorCount: j.errorCount,
        status: j.status,
        hasPinSheet: Array.isArray(j.pinSheetData) && j.pinSheetData.length > 0,
        createdAt: j.createdAt.toISOString(),
      }))}
    />
  );
}
