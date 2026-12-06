"use client";

import * as React from "react";
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Dialog,
  FormField,
  Input,
  PageHeader,
  ResponsiveTable,
  Select,
  useToast,
} from "@sms/ui";
import { SchoolAdminShell } from "./school-admin-shell";

const DAYS = ["", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];

interface SlotItem {
  id: string;
  classId: string;
  subjectId: string;
  teacherId: string | null;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  room: string | null;
}

export function TimetableManager({
  schoolName,
  userName,
  classes,
  subjects,
  teachers,
  initialSlots,
}: {
  schoolName: string;
  userName: string;
  classes: Array<{ id: string; name: string }>;
  subjects: Array<{ id: string; name: string }>;
  teachers: Array<{ id: string; name: string }>;
  initialSlots: SlotItem[];
}) {
  const { toast } = useToast();
  const [slots, setSlots] = React.useState(initialSlots);
  const [classId, setClassId] = React.useState(classes[0]?.id || "");
  const [subjectId, setSubjectId] = React.useState(subjects[0]?.id || "");
  const [teacherId, setTeacherId] = React.useState("");
  const [dayOfWeek, setDayOfWeek] = React.useState("1");
  const [startTime, setStartTime] = React.useState("08:00");
  const [endTime, setEndTime] = React.useState("09:00");
  const [saving, setSaving] = React.useState(false);

  const [editing, setEditing] = React.useState<SlotItem | null>(null);

  const classMap = new Map(classes.map((c) => [c.id, c.name]));
  const subjectMap = new Map(subjects.map((s) => [s.id, s.name]));
  const teacherMap = new Map(teachers.map((t) => [t.id, t.name]));

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/admin/timetable", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          classId,
          subjectId,
          teacherId: teacherId || null,
          dayOfWeek: Number(dayOfWeek),
          startTime,
          endTime,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast(data.error || "Could not add slot.", "error");
        return;
      }
      setSlots((prev) => [...prev, data.slot]);
      toast("Timetable slot added.", "success");
    } finally {
      setSaving(false);
    }
  }

  async function handleUpdate(e: React.FormEvent) {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      const res = await fetch("/api/admin/timetable", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: editing.id,
          classId: editing.classId,
          subjectId: editing.subjectId,
          teacherId: editing.teacherId || null,
          dayOfWeek: Number(editing.dayOfWeek),
          startTime: editing.startTime,
          endTime: editing.endTime,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast(data.error || "Could not update slot.", "error");
        return;
      }
      setSlots((prev) =>
        prev.map((s) => (s.id === editing.id ? data.slot : s))
      );
      setEditing(null);
      toast("Timetable slot updated.", "success");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    const res = await fetch(`/api/admin/timetable?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setSlots((prev) => prev.filter((s) => s.id !== id));
      toast("Timetable slot removed.", "success");
    }
  }

  return (
    <SchoolAdminShell schoolName={schoolName} userName={userName}>
      <PageHeader
        title="Timetable builder"
        description="Add, edit, or remove lessons with automatic class and teacher clash detection."
      />

      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Add lesson slot</CardTitle>
          </CardHeader>
          <CardContent className="pt-4">
            <form
              onSubmit={handleAdd}
              className="grid gap-3 sm:grid-cols-3 items-end"
            >
              <FormField id="tt-cls" label="Class">
                <Select
                  id="tt-cls"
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
              <FormField id="tt-sub" label="Subject">
                <Select
                  id="tt-sub"
                  value={subjectId}
                  onChange={(e) => setSubjectId(e.target.value)}
                >
                  {subjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </Select>
              </FormField>
              <FormField id="tt-tch" label="Teacher">
                <Select
                  id="tt-tch"
                  value={teacherId}
                  onChange={(e) => setTeacherId(e.target.value)}
                >
                  <option value="">Unassigned</option>
                  {teachers.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </Select>
              </FormField>
              <FormField id="tt-day" label="Day">
                <Select
                  id="tt-day"
                  value={dayOfWeek}
                  onChange={(e) => setDayOfWeek(e.target.value)}
                >
                  <option value="1">Monday</option>
                  <option value="2">Tuesday</option>
                  <option value="3">Wednesday</option>
                  <option value="4">Thursday</option>
                  <option value="5">Friday</option>
                </Select>
              </FormField>
              <FormField id="tt-start" label="Start time">
                <Input
                  id="tt-start"
                  type="time"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                />
              </FormField>
              <FormField id="tt-end" label="End time">
                <Input
                  id="tt-end"
                  type="time"
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                />
              </FormField>
              <div className="sm:col-span-3 flex justify-end">
                <Button type="submit" disabled={saving}>
                  {saving ? "Checking..." : "Add slot"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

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
              key: "cls",
              header: "Class",
              render: (s) => classMap.get(s.classId) || "-",
            },
            {
              key: "sub",
              header: "Subject",
              render: (s) => subjectMap.get(s.subjectId) || "-",
            },
            {
              key: "tch",
              header: "Teacher",
              render: (s) =>
                (s.teacherId && teacherMap.get(s.teacherId)) || "-",
            },
            {
              key: "actions",
              header: "Actions",
              numeric: true,
              render: (s) => (
                <div className="flex justify-end gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setEditing(s)}
                  >
                    Edit
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => handleDelete(s.id)}
                  >
                    Delete
                  </Button>
                </div>
              ),
            },
          ]}
        />
      </div>

      <Dialog
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title="Edit timetable slot"
      >
        {editing ? (
          <form onSubmit={handleUpdate} className="space-y-3">
            <FormField id="ed-cls" label="Class">
              <Select
                id="ed-cls"
                value={editing.classId}
                onChange={(e) =>
                  setEditing({ ...editing, classId: e.target.value })
                }
              >
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </Select>
            </FormField>
            <FormField id="ed-sub" label="Subject">
              <Select
                id="ed-sub"
                value={editing.subjectId}
                onChange={(e) =>
                  setEditing({ ...editing, subjectId: e.target.value })
                }
              >
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </Select>
            </FormField>
            <FormField id="ed-tch" label="Teacher">
              <Select
                id="ed-tch"
                value={editing.teacherId || ""}
                onChange={(e) =>
                  setEditing({ ...editing, teacherId: e.target.value || null })
                }
              >
                <option value="">Unassigned</option>
                {teachers.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </Select>
            </FormField>
            <FormField id="ed-day" label="Day">
              <Select
                id="ed-day"
                value={String(editing.dayOfWeek)}
                onChange={(e) =>
                  setEditing({ ...editing, dayOfWeek: Number(e.target.value) })
                }
              >
                <option value="1">Monday</option>
                <option value="2">Tuesday</option>
                <option value="3">Wednesday</option>
                <option value="4">Thursday</option>
                <option value="5">Friday</option>
              </Select>
            </FormField>
            <div className="grid gap-3 sm:grid-cols-2">
              <FormField id="ed-start" label="Start time">
                <Input
                  id="ed-start"
                  type="time"
                  value={editing.startTime}
                  onChange={(e) =>
                    setEditing({ ...editing, startTime: e.target.value })
                  }
                />
              </FormField>
              <FormField id="ed-end" label="End time">
                <Input
                  id="ed-end"
                  type="time"
                  value={editing.endTime}
                  onChange={(e) =>
                    setEditing({ ...editing, endTime: e.target.value })
                  }
                />
              </FormField>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="secondary" onClick={() => setEditing(null)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                Save changes
              </Button>
            </div>
          </form>
        ) : null}
      </Dialog>
    </SchoolAdminShell>
  );
}
