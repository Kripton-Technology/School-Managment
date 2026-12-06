"use client";

import * as React from "react";
import {
  Badge,
  Button,
  Card,
  CardContent,
  EmptyState,
  FormField,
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
  const todayIso = new Date().toISOString().slice(0, 10);
  const [classId, setClassId] = React.useState(classes[0]?.id || "");
  const [students, setStudents] = React.useState<StudentAttRow[]>([]);
  const [statuses, setStatuses] = React.useState<Record<string, AttStatus>>({});
  const [timestamps, setTimestamps] = React.useState<Record<string, string>>({});
  const [saving, setSaving] = React.useState(false);

  const loadRoster = React.useCallback(async () => {
    if (!classId) return;
    const res = await fetch(
      `/api/teacher/attendance?classId=${encodeURIComponent(classId)}&date=${encodeURIComponent(todayIso)}`
    );
    if (!res.ok) return;
    const data = await res.json();
    setStudents(data.students);
    const map: Record<string, AttStatus> = {};
    const tsMap: Record<string, string> = {};
    for (const s of data.students as StudentAttRow[]) {
      map[s.id] = "present";
    }
    for (const ex of data.existing as Array<{
      studentId: string;
      status: AttStatus;
      createdAt?: string;
    }>) {
      map[ex.studentId] = ex.status;
      if (ex.createdAt) {
        tsMap[ex.studentId] = new Date(ex.createdAt).toLocaleTimeString();
      }
    }
    setStatuses(map);
    setTimestamps(tsMap);
  }, [classId, todayIso]);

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
        body: JSON.stringify({ classId, date: todayIso, records }),
      });
      if (!res.ok) {
        const data = await res.json();
        toast(data.error || "Could not save attendance.", "error");
        return;
      }
      toast("Today's attendance saved.", "success");
      await loadRoster();
    } finally {
      setSaving(false);
    }
  }

  const presentCount = students.filter(
    (s) => (statuses[s.id] || "present") === "present"
  ).length;

  return (
    <TeacherShell schoolName={schoolName} userName={userName}>
      <PageHeader
        title="Today's attendance"
        description={`Date: ${todayIso} (only today's attendance can be recorded) · ${presentCount}/${students.length} present`}
        action={
          <Button
            variant="secondary"
            size="sm"
            disabled={students.length === 0}
            onClick={() => {
              const all: Record<string, AttStatus> = {};
              for (const s of students) all[s.id] = "present";
              setStatuses(all);
            }}
          >
            Mark all present
          </Button>
        }
      />

      {classes.length === 0 ? (
        <EmptyState message="No classes have been assigned to you yet." />
      ) : (
        <>
          <Card className="mb-6">
            <CardContent className="p-4 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <FormField id="att-cls" label="Assigned class">
                <Select
                  id="att-cls"
                  value={classId}
                  onChange={(e) => setClassId(e.target.value)}
                  className="sm:w-64"
                >
                  {classes.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </Select>
              </FormField>
              <Badge variant="neutral">Today: {todayIso}</Badge>
            </CardContent>
          </Card>

          {students.length === 0 ? (
            <EmptyState message="No students in this class yet." />
          ) : (
            <div className="space-y-3">
              {students.map((stu) => {
                const current = statuses[stu.id] || "present";
                const markedTime = timestamps[stu.id];
                return (
                  <Card key={stu.id}>
                    <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                      <div>
                        <div className="font-semibold text-[var(--foreground)]">
                          {stu.firstName} {stu.lastName}
                        </div>
                        <div className="text-xs text-[var(--foreground-muted)]">
                          {stu.studentNumber}
                          {markedTime ? ` · Marked at ${markedTime}` : ""}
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
                  {saving ? "Saving..." : "Save today's attendance"}
                </Button>
              </div>
            </div>
          )}
        </>
      )}
    </TeacherShell>
  );
}
