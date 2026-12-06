import { createSchoolDb } from "@sms/shared";
import { requireSchoolRole } from "@/lib/auth-guards";
import { getCachedSchoolProfile } from "@/lib/school-profile";
import { getStudentPortalData } from "@/lib/portal-data";
import { PayToViewResults } from "@/components/pay-to-view-results";

export default async function StudentResultsPage({
  searchParams,
}: {
  searchParams: Promise<{ reference?: string; trxref?: string }>;
}) {
  const session = await requireSchoolRole(["student"]);
  const profile = await getCachedSchoolProfile();
  const db = createSchoolDb();
  const params = await searchParams;
  const data = await getStudentPortalData(db, session.user.id);

  if (!data) {
    return null;
  }

  return (
    <PayToViewResults
      mode="student"
      schoolName={profile.name}
      userName={`${data.student.firstName} ${data.student.lastName}`}
      studentId={data.student.id}
      studentName={`${data.student.firstName} ${data.student.lastName}`}
      termName={data.termName}
      currency={data.currency}
      feeGhs={data.feeGhs}
      resultStatus={data.resultStatus}
      paystackReference={params.reference || params.trxref}
      subjectAverages={data.subjectAverages}
    />
  );
}
