import { createSchoolDb } from "@sms/shared";
import {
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

export default async function StudentScoresPage() {
  const session = await requireSchoolRole(["student"]);
  const profile = await getCachedSchoolProfile();
  const db = createSchoolDb();
  const data = await getStudentPortalData(db, session.user.id);

  if (!data) return null;

  const chartPoints = data.recentScores
    .slice()
    .reverse()
    .map((s) => ({ label: s.title, value: s.pct }));

  return (
    <StudentParentShell
      mode="student"
      schoolName={profile.name}
      userName={`${data.student.firstName} ${data.student.lastName}`}
    >
      <PageHeader
        title="My scores"
        description={`${data.className} · ${data.termName}`}
      />

      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Term progress</CardTitle>
            <CardDescription>
              Percentage trend across your recent class tests and homework.
            </CardDescription>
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
