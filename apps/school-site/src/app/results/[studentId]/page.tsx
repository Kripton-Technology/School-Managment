import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { and, eq } from "drizzle-orm";
import {
  createSchoolDb,
  schoolSchema,
  generateTotpQrDataUrl,
} from "@sms/shared";
import { Button } from "@sms/ui";
import { requireSchoolSession } from "@/lib/auth-guards";
import { verifyParentOwnsStudent } from "@/lib/portal-data";
import { getCachedSchoolProfile } from "@/lib/school-profile";
import { PrintReportButton } from "@/components/print-report-button";

export default async function ReportCardPage({
  params,
}: {
  params: Promise<{ studentId: string }>;
}) {
  const session = await requireSchoolSession();
  const { studentId } = await params;
  const db = createSchoolDb();

  // Server-side ownership check
  if (session.user.role === "student" && session.user.id !== studentId) {
    redirect("/unauthorized");
  }
  if (session.user.role === "parent") {
    const owns = await verifyParentOwnsStudent(db, session.user.id, studentId);
    if (!owns) redirect("/unauthorized");
  }

  const profile = await getCachedSchoolProfile();
  const [student] = await db
    .select()
    .from(schoolSchema.students)
    .where(eq(schoolSchema.students.id, studentId))
    .limit(1);

  if (!student) notFound();

  const [term] = await db
    .select()
    .from(schoolSchema.terms)
    .where(eq(schoolSchema.terms.isCurrent, true))
    .limit(1);

  if (!term) {
    return (
      <div className="p-8 text-center">
        <p>No active term found.</p>
      </div>
    );
  }

  const [cls] = student.classId
    ? await db
        .select()
        .from(schoolSchema.classes)
        .where(eq(schoolSchema.classes.id, student.classId))
        .limit(1)
    : [];

  // Payment / settlement gate (staff bypasses gate)
  const isStaff = !["student", "parent"].includes(session.user.role);
  if (!isStaff) {
    const [payment] = await db
      .select()
      .from(schoolSchema.paymentsLedger)
      .where(
        and(
          eq(schoolSchema.paymentsLedger.studentId, studentId),
          eq(schoolSchema.paymentsLedger.termId, term.id)
        )
      )
      .limit(1);

    const [schoolProf] = await db
      .select({ collectionMode: schoolSchema.schoolProfile.collectionMode })
      .from(schoolSchema.schoolProfile)
      .limit(1);

    const unlocked =
      (payment && (payment.status === "success" || payment.feeExempt)) ||
      (schoolProf?.collectionMode === "school" &&
        (term.accessOpen || cls?.accessOpen));

    if (!unlocked) {
      redirect(
        session.user.role === "parent"
          ? `/parent/results?child=${studentId}`
          : "/student/results"
      );
    }
  }

  const [summary] = await db
    .select()
    .from(schoolSchema.resultSummaries)
    .where(
      and(
        eq(schoolSchema.resultSummaries.studentId, studentId),
        eq(schoolSchema.resultSummaries.termId, term.id)
      )
    )
    .limit(1);

  if (!summary) {
    return (
      <div className="mx-auto max-w-2xl p-8 text-center space-y-4">
        <h1 className="text-xl font-semibold">Results not published yet</h1>
        <p className="text-sm text-[var(--foreground-muted)]">
          The head teacher has not published results for this class yet.
        </p>
        <Link href="/portal">
          <Button variant="secondary">Back to portal</Button>
        </Link>
      </div>
    );
  }

  const baseUrl = process.env.AUTH_URL || "http://localhost:3000";
  const verifyUrl = `${baseUrl.replace(/\/$/, "")}/verify/${summary.verificationToken}`;
  const qrDataUrl = await generateTotpQrDataUrl(verifyUrl);

  return (
    <div className="min-h-screen bg-white text-black p-4 sm:p-8">
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="flex items-center justify-between print:hidden">
          <Link href="/portal">
            <Button variant="secondary" size="sm">
              Back
            </Button>
          </Link>
          <PrintReportButton />
        </div>

        <div className="border border-black p-6 space-y-6">
          {/* Header */}
          <div className="flex items-center justify-between border-b border-black pb-4">
            <div className="flex items-center gap-4">
              {profile.logoUrl ? (
                <img
                  src={profile.logoUrl}
                  alt={profile.name}
                  className="h-14 w-14 object-contain"
                />
              ) : null}
              <div>
                <h1 className="text-2xl font-semibold">{profile.name}</h1>
                {profile.slogan ? (
                  <p className="text-sm">{profile.slogan}</p>
                ) : null}
                <p className="text-sm font-semibold mt-1">
                  End of Term Report Card — {term.name}
                </p>
              </div>
            </div>
            <img
              src={qrDataUrl}
              alt="Verification QR Code"
              className="h-20 w-20 border border-gray-300"
            />
          </div>

          {/* Student Details */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm border-b border-black pb-4">
            <div>
              <span className="font-semibold">Student: </span>
              {student.firstName} {student.lastName}
            </div>
            <div>
              <span className="font-semibold">ID: </span>
              {student.studentNumber}
            </div>
            <div>
              <span className="font-semibold">Class: </span>
              {cls?.name || "-"}
            </div>
            <div>
              <span className="font-semibold">Position: </span>
              {summary.positionInClass} of {summary.classSize}
            </div>
          </div>

          {/* Subject Table */}
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="border-b border-black text-left">
                <th className="py-2">Subject</th>
                <th className="py-2 text-right">Class</th>
                <th className="py-2 text-right">Exam</th>
                <th className="py-2 text-right">Total</th>
                <th className="py-2 text-right">Grade</th>
                <th className="py-2 pl-4">Remark</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-300">
              {summary.subjectBreakdown.map((sub) => (
                <tr key={sub.subjectId}>
                  <td className="py-2 font-semibold">{sub.subjectName}</td>
                  <td className="py-2 text-right tabular-nums">
                    {sub.classScore}
                  </td>
                  <td className="py-2 text-right tabular-nums">
                    {sub.examScore}
                  </td>
                  <td className="py-2 text-right tabular-nums font-semibold">
                    {sub.totalScore}
                  </td>
                  <td className="py-2 text-right font-semibold">{sub.grade}</td>
                  <td className="py-2 pl-4">{sub.remark}</td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Summary Footer */}
          <div className="grid sm:grid-cols-3 gap-4 border-t border-black pt-4 text-sm">
            <div>
              <span className="font-semibold">Average: </span>
              {summary.overallAveragePct}% (Class avg: {summary.classAveragePct}%)
            </div>
            <div>
              <span className="font-semibold">Attendance: </span>
              {summary.attendancePresent} of {summary.attendanceTotal} days
            </div>
            <div>
              <span className="font-semibold">Next term reopens: </span>
              {term.reopeningDate || "To be announced"}
            </div>
          </div>

          {(summary.teacherRemark || summary.headRemark) ? (
            <div className="space-y-1 text-sm border-t border-gray-300 pt-3">
              {summary.teacherRemark ? (
                <div>
                  <span className="font-semibold">Class teacher: </span>
                  {summary.teacherRemark}
                </div>
              ) : null}
              {summary.headRemark ? (
                <div>
                  <span className="font-semibold">Head teacher: </span>
                  {summary.headRemark}
                </div>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
