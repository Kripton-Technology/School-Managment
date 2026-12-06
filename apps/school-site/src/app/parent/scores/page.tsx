import Link from "next/link";
import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { createSchoolDb, schoolSchema } from "@sms/shared";
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  PageHeader,
  ResponsiveTable,
} from "@sms/ui";
import { requireSchoolRole } from "@/lib/auth-guards";
import { getCachedSchoolProfile } from "@/lib/school-profile";
import { getStudentPortalData } from "@/lib/portal-data";
import { StudentParentShell } from "@/components/student-parent-shell";
import { TrendChart } from "@/components/trend-chart";

export default async function ParentScoresPage({
  searchParams,
}: {
  searchParams: Promise<{ child?: string }>;
}) {
  const session = await requireSchoolRole(["parent"]);
  const profile = await getCachedSchoolProfile();
  const db = createSchoolDb();
  const params = await searchParams;

  const linkedChildren = await db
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

  if (linkedChildren.length === 0) redirect("/parent");

  const activeChild =
    linkedChildren.find((c) => c.studentId === params.child) ??
    linkedChildren[0];
  const data = await getStudentPortalData(db, activeChild.studentId);
  if (!data) redirect("/parent");

  const chartPoints = data.recentScores
    .slice()
    .reverse()
    .map((s) => ({ label: s.title, value: s.pct }));

  return (
    <StudentParentShell
      mode="parent"
      schoolName={profile.name}
      userName={session.user.name || "Parent"}
    >
      <PageHeader
        title={`Scores for ${activeChild.firstName}`}
        description={`${data.className} · ${data.termName}`}
      />

      <div className="space-y-6">
        {linkedChildren.length > 1 ? (
          <div className="flex flex-wrap gap-2">
            {linkedChildren.map((child) => (
              <Link
                key={child.studentId}
                href={`/parent/scores?child=${child.studentId}`}
              >
                <Button
                  size="sm"
                  variant={
                    child.studentId === activeChild.studentId
                      ? "primary"
                      : "secondary"
                  }
                >
                  {child.firstName} {child.lastName}
                </Button>
              </Link>
            ))}
          </div>
        ) : null}

        <Card>
          <CardHeader>
            <CardTitle>Term progress</CardTitle>
            <CardDescription>Classwork and test percentages.</CardDescription>
          </CardHeader>
          <CardContent className="pt-4">
            <TrendChart points={chartPoints} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Subject averages</CardTitle>
          </CardHeader>
          <CardContent className="pt-4">
            {data.subjectAverages.length === 0 ? (
              <EmptyState message="No subject averages computed yet." />
            ) : (
              <ResponsiveTable
                data={data.subjectAverages}
                getRowKey={(r) => r.subjectId}
                columns={[
                  { key: "sub", header: "Subject", render: (r) => r.subject },
                  {
                    key: "count",
                    header: "Assessments",
                    numeric: true,
                    render: (r) => r.assessmentCount,
                  },
                  {
                    key: "avg",
                    header: "Average",
                    numeric: true,
                    render: (r) => `${r.averagePct}%`,
                  },
                ]}
              />
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>All recorded scores</CardTitle>
          </CardHeader>
          <CardContent className="pt-4">
            {data.recentScores.length === 0 ? (
              <EmptyState message="No scores posted yet." />
            ) : (
              <ResponsiveTable
                data={data.recentScores}
                getRowKey={(s) => s.id}
                columns={[
                  { key: "sub", header: "Subject", render: (s) => s.subject },
                  { key: "title", header: "Assessment", render: (s) => s.title },
                  {
                    key: "mark",
                    header: "Mark",
                    numeric: true,
                    render: (s) => `${s.mark} / ${s.maxMark}`,
                  },
                  {
                    key: "pct",
                    header: "Score",
                    numeric: true,
                    render: (s) => `${s.pct}%`,
                  },
                  { key: "date", header: "Date", render: (s) => s.date },
                ]}
              />
            )}
          </CardContent>
        </Card>
      </div>
    </StudentParentShell>
  );
}
