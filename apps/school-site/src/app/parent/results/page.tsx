import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { createSchoolDb, schoolSchema } from "@sms/shared";
import { requireSchoolRole } from "@/lib/auth-guards";
import { getCachedSchoolProfile } from "@/lib/school-profile";
import { getStudentPortalData } from "@/lib/portal-data";
import { PayToViewResults } from "@/components/pay-to-view-results";

export default async function ParentResultsPage({
  searchParams,
}: {
  searchParams: Promise<{ child?: string; reference?: string; trxref?: string }>;
}) {
  const session = await requireSchoolRole(["parent"]);
  const profile = await getCachedSchoolProfile();
  const db = createSchoolDb();
  const params = await searchParams;

  const children = await db
    .select({
      studentId: schoolSchema.students.id,
      firstName: schoolSchema.students.firstName,
      lastName: schoolSchema.students.lastName,
    })
    .from(schoolSchema.parentStudents)
    .innerJoin(
      schoolSchema.students,
      eq(schoolSchema.parentStudents.studentId, schoolSchema.students.id)
    )
    .where(eq(schoolSchema.parentStudents.parentUserId, session.user.id));

  if (children.length === 0) {
    redirect("/parent");
  }

  const active =
    children.find((c) => c.studentId === params.child) ?? children[0];
  const data = await getStudentPortalData(db, active.studentId);
  if (!data) redirect("/parent");

  return (
    <PayToViewResults
      mode="parent"
      schoolName={profile.name}
      userName={session.user.name || "Parent"}
      studentId={active.studentId}
      studentName={`${active.firstName} ${active.lastName}`}
      termName={data.termName}
      currency={data.currency}
      feeGhs={data.feeGhs}
      resultStatus={data.resultStatus}
      paystackReference={params.reference || params.trxref}
      subjectAverages={data.subjectAverages}
    />
  );
}
