import Link from "next/link";
import { and, desc, eq, inArray } from "drizzle-orm";
import { createSchoolDb, schoolSchema } from "@sms/shared";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  PageHeader,
} from "@sms/ui";
import { requireSchoolRole } from "@/lib/auth-guards";
import { getCachedSchoolProfile } from "@/lib/school-profile";
import { getTeacherAssignments } from "@/lib/teacher-assignments";
import { TeacherShell } from "@/components/teacher-shell";

export default async function TeacherPortalPage() {
  const session = await requireSchoolRole(["teacher", "class_teacher"]);
  const profile = await getCachedSchoolProfile();
  const db = createSchoolDb();

  const assignments = await getTeacherAssignments(
    db,
    session.user.id,
    session.user.role
  );

  const todayStr = new Date().toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  const todayIso = new Date().toISOString().slice(0, 10);

  const classIds = assignments.classes.map((c) => c.id);
  const [todayAtt, recentAssessments] = await Promise.all([
    classIds.length > 0
      ? db
          .select({ classId: schoolSchema.attendanceRecords.classId })
          .from(schoolSchema.attendanceRecords)
          .where(
            and(
              inArray(schoolSchema.attendanceRecords.classId, classIds),
              eq(schoolSchema.attendanceRecords.date, todayIso)
            )
          )
      : Promise.resolve([]),
    db
      .select()
      .from(schoolSchema.assessments)
      .where(eq(schoolSchema.assessments.teacherId, session.user.id))
      .orderBy(desc(schoolSchema.assessments.date))
      .limit(10),
  ]);

  const classesWithAtt = new Set(todayAtt.map((a) => a.classId)).size;
  const classMap = new Map(assignments.classes.map((c) => [c.id, c.name]));
  const subjectMap = new Map(assignments.subjects.map((s) => [s.id, s.name]));

  // Find pending assessments with missing scores
  const assessIds = recentAssessments.map((a) => a.id);
  const [studentsInClasses, existingScores] = await Promise.all([
    classIds.length > 0
      ? db
          .select({
            id: schoolSchema.students.id,
            classId: schoolSchema.students.classId,
          })
          .from(schoolSchema.students)
          .where(
            and(
              inArray(schoolSchema.students.classId, classIds),
              eq(schoolSchema.students.isActive, true)
            )
          )
      : Promise.resolve([]),
    assessIds.length > 0
      ? db
          .select({ assessmentId: schoolSchema.scores.assessmentId })
          .from(schoolSchema.scores)
          .where(inArray(schoolSchema.scores.assessmentId, assessIds))
      : Promise.resolve([]),
  ]);

  const pendingAssessments = recentAssessments
    .map((a) => {
      const totalInClass = studentsInClasses.filter(
        (s) => s.classId === a.classId
      ).length;
      const entered = existingScores.filter(
        (s) => s.assessmentId === a.id
      ).length;
      const missing = Math.max(0, totalInClass - entered);
      return { ...a, missing };
    })
    .filter((a) => a.missing > 0);

  return (
    <TeacherShell
      schoolName={profile.name}
      userName={session.user.name || "Teacher"}
    >
      <PageHeader
        title={`Good day, ${session.user.name || "Teacher"}`}
        description={`${todayStr} · Attendance taken for ${classesWithAtt} of ${assignments.classes.length} assigned classes today.`}
      />

      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>My assigned classes and subjects</CardTitle>
            <CardDescription>
              Assigned to you by the school administrator.
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-4">
            {assignments.allocations.length === 0 &&
            assignments.classes.length === 0 ? (
              <EmptyState message="No classes or subjects have been assigned to you yet. Contact your school administrator." />
            ) : (
              <div className="divide-y divide-[var(--border)]">
                {assignments.allocations.map((alloc) => (
                  <div
                    key={`${alloc.classId}-${alloc.subjectId}`}
                    className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 py-3"
                  >
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-[var(--foreground)]">
                        {alloc.className}
                      </span>
                      <Badge variant="neutral">{alloc.subjectName}</Badge>
                    </div>
                    <div className="flex gap-2">
                      <Link
                        href={`/teacher/attendance?classId=${alloc.classId}`}
                      >
                        <Button variant="secondary" size="sm">
                          Enter attendance
                        </Button>
                      </Link>
                      <Link
                        href={`/teacher/scores?classId=${alloc.classId}&subjectId=${alloc.subjectId}`}
                      >
                        <Button size="sm">Enter scores</Button>
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {pendingAssessments.length > 0 ? (
          <Card>
            <CardHeader>
              <CardTitle>To do: pending score entries</CardTitle>
              <CardDescription>
                Assessments that still have students without marks.
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-4">
              <div className="divide-y divide-[var(--border)]">
                {pendingAssessments.map((a) => (
                  <div
                    key={a.id}
                    className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 py-3"
                  >
                    <div>
                      <span className="font-semibold">
                        {classMap.get(a.classId) || "Class"}{" "}
                        {subjectMap.get(a.subjectId) || ""} — {a.title}
                      </span>
                      <div className="text-sm text-[var(--foreground-muted)]">
                        {a.missing} students missing
                      </div>
                    </div>
                    <Link
                      href={`/teacher/scores?classId=${a.classId}&subjectId=${a.subjectId}`}
                    >
                      <Button size="sm">Enter scores</Button>
                    </Link>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        ) : null}
      </div>
    </TeacherShell>
  );
}
