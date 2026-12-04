"use client";

import * as React from "react";
import {
  Button,
  Card,
  CardContent,
  EmptyState,
  FormField,
  Input,
  PageHeader,
  Select,
  useToast,
} from "@sms/ui";
import { TeacherShell } from "./teacher-shell";

interface ClassOption {
  id: string;
  name: string;
}

interface StudentAttRow {
  id: string;
  studentNumber: string;
  firstName: string;
  lastName: string;
}

type AttStatus = "present" | "absent" | "late" | "excused";

export function TeacherAttendance({
  schoolName,
  userName,
  classes,
}: {
  schoolName: string;
  userName: string;
  classes: ClassOption[];
}) {
  const { toast } = useToast();
  const [classId, setClassId] = React.useState(classes[0]?.id || "");
  const [date, setDate] = React.useState(new Date().toISOString().slice(0, 10));
  const [students, setStudents] = React.useState<StudentAttRow[]>([]);
  const [statuses, setStatuses] = React.useState<Record<string, AttStatus>>({});
  const [saving, setSaving] = React.useState(false);

  const loadRoster = React.useCallback(async () => {
    if (!classId) return;
    const res = await fetch(
      `/api/teacher/attendance?classId=${encodeURIComponent(classId)}&date=${encodeURIComponent(date)}`
    );
    if (!res.ok) return;
    const data = await res.json();
    setStudents(data.students);
    const map: Record<string, AttStatus> = {};
    for (const s of data.students as StudentAttRow[]) {
      map[s.id] = "present";
    }
    for (const ex of data.existing as Array<{
      studentId: string;
      status: AttStatus;
    }>) {
      map[ex.studentId] = ex.status;
    }
    setStatuses(map);
  }, [classId, date]);

  React.useEffect(() => {
    loadRoster();
  }, [loadRoster]);

  async function handleSave() {
    setSaving(true);
    try {
      const records = students.map((s) => ({
        studentId: s.id,
        status: statuses[s.id] || "present",
      }));
      const res = await fetch("/api/teacher/attendance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ classId, date, records }),
      });
      if (!res.ok) {
        const data = await res.json();
        toast(data.error || "Could not save attendance.", "error");
        return;
      }
      toast("Attendance saved.", "success");
    } finally {
      setSaving(false);
    }
  }

  return (
    <TeacherShell schoolName={schoolName} userName={userName}>
      <PageHeader
        title="Class attendance"
        description="Tap Present, Absent, Late, or Excused for each student."
      />

      <Card className="mb-6">
        <CardContent className="p-4 grid gap-4 sm:grid-cols-2">
          <FormField id="att-cls" label="Class">
            <Select
              id="att-cls"
              value={classId}
              onChange={(e) => setClassId(e.target.value)}
            >
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
          </FormField>
          <FormField id="att-date" label="Date">
            <Input
              id="att-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </FormField>
        </CardContent>
      </Card>

      {students.length === 0 ? (
        <EmptyState message="No students in this class yet." />
      ) : (
        <div className="space-y-3">
          {students.map((stu) => {
            const current = statuses[stu.id] || "present";
            return (
              <Card key={stu.id}>
                <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div>
                    <div className="font-semibold text-[var(--foreground)]">
                      {stu.firstName} {stu.lastName}
                    </div>
                    <div className="text-xs text-[var(--foreground-muted)]">
                      {stu.studentNumber}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {(["present", "absent", "late", "excused"] as const).map(
                      (st) => (
                        <Button
                          key={st}
                          size="sm"
                          variant={current === st ? "primary" : "secondary"}
                          onClick={() =>
                            setStatuses((prev) => ({ ...prev, [stu.id]: st }))
                          }
                        >
                          {st[0].toUpperCase() + st.slice(1)}
                        </Button>
                      )
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}

          <div className="flex justify-end pt-2">
            <Button disabled={saving} onClick={handleSave}>
              {saving ? "Saving..." : "Save attendance"}
            </Button>
          </div>
        </div>
      )}
    </TeacherShell>
  );
}
