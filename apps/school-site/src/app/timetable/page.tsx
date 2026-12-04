import Link from "next/link";
import { asc } from "drizzle-orm";
import { createSchoolDb, schoolSchema } from "@sms/shared";
import { Button, Card, CardContent, PageHeader, ResponsiveTable } from "@sms/ui";
import { requireSchoolSession } from "@/lib/auth-guards";

const DAYS = ["", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];

export default async function TimetablePage() {
  await requireSchoolSession();
  const db = createSchoolDb();

  const [slots, classes, subjects, teachers] = await Promise.all([
    db
      .select()
      .from(schoolSchema.timetableSlots)
      .orderBy(
        asc(schoolSchema.timetableSlots.dayOfWeek),
        asc(schoolSchema.timetableSlots.startTime)
      ),
    db.select().from(schoolSchema.classes),
    db.select().from(schoolSchema.subjects),
    db.select({ id: schoolSchema.users.id, name: schoolSchema.users.name }).from(schoolSchema.users),
  ]);

  const classMap = new Map(classes.map((c) => [c.id, c.name]));
  const subjectMap = new Map(subjects.map((s) => [s.id, s.name]));
  const teacherMap = new Map(teachers.map((t) => [t.id, t.name]));

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:px-8 space-y-6">
      <PageHeader
        title="Timetable"
        description="Weekly class schedule."
        action={
          <Link href="/portal">
            <Button variant="secondary" size="sm">
              Back to portal
            </Button>
          </Link>
        }
      />

      {slots.length === 0 ? (
        <Card>
          <CardContent className="p-6 text-sm text-[var(--foreground-muted)]">
            No timetable slots added yet.
          </CardContent>
        </Card>
      ) : (
        <ResponsiveTable
          data={slots}
          getRowKey={(s) => s.id}
          columns={[
            {
              key: "day",
              header: "Day",
              render: (s) => DAYS[s.dayOfWeek] || "-",
            },
            {
              key: "time",
              header: "Time",
              render: (s) => `${s.startTime} - ${s.endTime}`,
            },
            {
              key: "class",
              header: "Class",
              render: (s) => classMap.get(s.classId) || "-",
            },
            {
              key: "subject",
              header: "Subject",
              render: (s) => subjectMap.get(s.subjectId) || "-",
            },
            {
              key: "teacher",
              header: "Teacher",
              render: (s) =>
                (s.teacherId && teacherMap.get(s.teacherId)) || "-",
            },
          ]}
        />
      )}
    </div>
  );
}
