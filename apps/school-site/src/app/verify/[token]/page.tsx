import { eq } from "drizzle-orm";
import { createSchoolDb, schoolSchema } from "@sms/shared";
import { Badge, Card, CardContent } from "@sms/ui";
import { getCachedSchoolProfile } from "@/lib/school-profile";

export default async function VerifyReportCardPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const profile = await getCachedSchoolProfile();
  const db = createSchoolDb();

  const [summary] = await db
    .select()
    .from(schoolSchema.resultSummaries)
    .where(eq(schoolSchema.resultSummaries.verificationToken, token))
    .limit(1);

  if (!summary) {
    return (
      <div className="min-h-screen bg-[var(--background)] flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardContent className="p-6 text-center space-y-2">
            <Badge variant="error">Invalid</Badge>
            <h1 className="text-xl font-semibold">Report card not found</h1>
            <p className="text-sm text-[var(--foreground-muted)]">
              This verification code does not match any published report card.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const [[student], [term], [cls]] = await Promise.all([
    db
      .select()
      .from(schoolSchema.students)
      .where(eq(schoolSchema.students.id, summary.studentId))
      .limit(1),
    db
      .select()
      .from(schoolSchema.terms)
      .where(eq(schoolSchema.terms.id, summary.termId))
      .limit(1),
    db
      .select()
      .from(schoolSchema.classes)
      .where(eq(schoolSchema.classes.id, summary.classId))
      .limit(1),
  ]);

  return (
    <div className="min-h-screen bg-[var(--background)] flex items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardContent className="p-6 space-y-3">
          <Badge variant="success">Verified authentic</Badge>
          <h1 className="text-xl font-semibold">{profile.name}</h1>
          <div className="text-sm space-y-1">
            <div>
              <span className="text-[var(--foreground-muted)]">Student: </span>
              <strong>
                {student?.firstName} {student?.lastName} (
                {student?.studentNumber})
              </strong>
            </div>
            <div>
              <span className="text-[var(--foreground-muted)]">Class: </span>
              {cls?.name || "-"}
            </div>
            <div>
              <span className="text-[var(--foreground-muted)]">Term: </span>
              {term?.name || "-"}
            </div>
            <div>
              <span className="text-[var(--foreground-muted)]">Average: </span>
              {summary.overallAveragePct}% (Grade {summary.overallGrade})
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
