"use client";

import * as React from "react";
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  FormField,
  Input,
  PageHeader,
  ResponsiveTable,
  Select,
  useToast,
} from "@sms/ui";
import { SchoolAdminShell } from "./school-admin-shell";

interface ClassRow {
  id: string;
  name: string;
  stream: string | null;
  level: string | null;
  classTeacherId: string | null;
}

interface SubjectRow {
  id: string;
  name: string;
  code: string | null;
}

interface TeacherRow {
  id: string;
  name: string;
}

interface AllocationRow {
  id: string;
  classId: string;
  subjectId: string;
  teacherId: string | null;
}

export function ClassesManager({
  schoolName,
  userName,
  initialClasses,
  initialSubjects,
  initialAllocations,
  teachers,
  studentCounts = {},
}: {
  schoolName: string;
  userName: string;
  initialClasses: ClassRow[];
  initialSubjects: SubjectRow[];
  initialAllocations: AllocationRow[];
  teachers: TeacherRow[];
  studentCounts?: Record<string, number>;
}) {
  const { toast } = useToast();
  const [classes, setClasses] = React.useState(initialClasses);
  const [subjects, setSubjects] = React.useState(initialSubjects);
  const [allocations, setAllocations] = React.useState(initialAllocations);

  const [className, setClassName] = React.useState("");
  const [bulkNames, setBulkNames] = React.useState("");
  const [subjectName, setSubjectName] = React.useState("");
  const [assignClassId, setAssignClassId] = React.useState(
    initialClasses[0]?.id || ""
  );
  const [assignSubjectId, setAssignSubjectId] = React.useState(
    initialSubjects[0]?.id || ""
  );
  const [assignTeacherId, setAssignTeacherId] = React.useState("");

  async function refresh() {
    const res = await fetch("/api/admin/classes");
    if (res.ok) {
      const data = await res.json();
      setClasses(data.classes);
      setSubjects(data.subjects);
      setAllocations(data.allocations);
    }
  }

  async function postAction(payload: Record<string, unknown>, msg: string) {
    const res = await fetch("/api/admin/classes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) {
      toast(data.error || "Action failed.", "error");
      return;
    }
    toast(msg, "success");
    await refresh();
  }

  const classMap = new Map(classes.map((c) => [c.id, c.name]));
  const subjectMap = new Map(subjects.map((s) => [s.id, s.name]));
  const teacherMap = new Map(teachers.map((t) => [t.id, t.name]));

  return (
    <SchoolAdminShell schoolName={schoolName} userName={userName}>
      <PageHeader
        title="Classes and subjects"
        description="Manage classes, class teachers, subjects, and teacher allocations."
      />

      <div className="space-y-6">
        <div className="grid gap-6 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Add class</CardTitle>
              <CardDescription>
                Add one class or paste a comma-separated list.
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-4 space-y-4">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  await postAction(
                    { action: "create_class", name: className },
                    "Class added."
                  );
                  setClassName("");
                }}
                className="flex gap-2"
              >
                <Input
                  value={className}
                  onChange={(e) => setClassName(e.target.value)}
                  placeholder="e.g. JHS 1 A"
                  required
                />
                <Button type="submit">Add</Button>
              </form>

              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  await postAction(
                    { action: "bulk_classes", namesCsv: bulkNames },
                    "Classes imported."
                  );
                  setBulkNames("");
                }}
                className="space-y-2"
              >
                <FormField id="bulk-cls" label="Bulk add classes">
                  <Input
                    id="bulk-cls"
                    value={bulkNames}
                    onChange={(e) => setBulkNames(e.target.value)}
                    placeholder="JHS 1 A, JHS 1 B, JHS 2 A"
                    required
                  />
                </FormField>
                <Button type="submit" variant="secondary" size="sm">
                  Add list
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Add subject</CardTitle>
              <CardDescription>
                Create subjects taught across classes.
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-4 space-y-4">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  await postAction(
                    { action: "create_subject", name: subjectName },
                    "Subject added."
                  );
                  setSubjectName("");
                }}
                className="flex gap-2"
              >
                <Input
                  value={subjectName}
                  onChange={(e) => setSubjectName(e.target.value)}
                  placeholder="e.g. Mathematics"
                  required
                />
                <Button type="submit">Add</Button>
              </form>

              <div className="text-sm text-[var(--foreground-muted)]">
                {subjects.length} subjects configured.
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Classes list with Class Teacher assignment */}
        <Card>
          <CardHeader>
            <CardTitle>Classes ({classes.length})</CardTitle>
            <CardDescription>
              Assign a class teacher to each class and view enrollment counts.
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-4">
            <ResponsiveTable
              data={classes}
              getRowKey={(c) => c.id}
              columns={[
                { key: "name", header: "Class", render: (c) => c.name },
                {
                  key: "students",
                  header: "Students",
                  numeric: true,
                  render: (c) => studentCounts[c.id] ?? 0,
                },
                {
                  key: "teacher",
                  header: "Class teacher",
                  render: (c) => (
                    <Select
                      value={c.classTeacherId || ""}
                      onChange={(e) =>
                        postAction(
                          {
                            action: "set_class_teacher",
                            classId: c.id,
                            teacherId: e.target.value || null,
                          },
                          "Class teacher updated."
                        )
                      }
                      className="max-w-xs"
                    >
                      <option value="">Unassigned</option>
                      {teachers.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name}
                        </option>
                      ))}
                    </Select>
                  ),
                },
                {
                  key: "actions",
                  header: "Action",
                  numeric: true,
                  render: (c) => (
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() =>
                        postAction(
                          { action: "delete_class", classId: c.id },
                          "Class deleted."
                        )
                      }
                    >
                      Delete
                    </Button>
                  ),
                },
              ]}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Assign subject teacher</CardTitle>
            <CardDescription>
              Link a teacher to a class and subject for score entry.
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-4">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await postAction(
                  {
                    action: "assign_subject",
                    classId: assignClassId,
                    subjectId: assignSubjectId,
                    teacherId: assignTeacherId || null,
                  },
                  "Subject assigned."
                );
              }}
              className="grid gap-3 sm:grid-cols-4 items-end"
            >
              <FormField id="as-cls" label="Class">
                <Select
                  id="as-cls"
                  value={assignClassId}
                  onChange={(e) => setAssignClassId(e.target.value)}
                  required
                >
                  {classes.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </Select>
              </FormField>
              <FormField id="as-sub" label="Subject">
                <Select
                  id="as-sub"
                  value={assignSubjectId}
                  onChange={(e) => setAssignSubjectId(e.target.value)}
                  required
                >
                  {subjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </Select>
              </FormField>
              <FormField id="as-tch" label="Teacher">
                <Select
                  id="as-tch"
                  value={assignTeacherId}
                  onChange={(e) => setAssignTeacherId(e.target.value)}
                >
                  <option value="">Unassigned</option>
                  {teachers.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </Select>
              </FormField>
              <Button type="submit">Assign</Button>
            </form>

            {allocations.length > 0 ? (
              <div className="mt-6">
                <ResponsiveTable
                  data={allocations}
                  getRowKey={(a) => a.id}
                  columns={[
                    {
                      key: "class",
                      header: "Class",
                      render: (a) => classMap.get(a.classId) || "-",
                    },
                    {
                      key: "subject",
                      header: "Subject",
                      render: (a) => subjectMap.get(a.subjectId) || "-",
                    },
                    {
                      key: "teacher",
                      header: "Teacher",
                      render: (a) =>
                        (a.teacherId && teacherMap.get(a.teacherId)) ||
                        "Unassigned",
                    },
                    {
                      key: "actions",
                      header: "Action",
                      numeric: true,
                      render: (a) => (
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() =>
                            postAction(
                              { action: "delete_allocation", allocationId: a.id },
                              "Allocation removed."
                            )
                          }
                        >
                          Remove
                        </Button>
                      ),
                    },
                  ]}
                />
              </div>
            ) : null}
          </CardContent>
        </Card>
      </div>
    </SchoolAdminShell>
  );
}
