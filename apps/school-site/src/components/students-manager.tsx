"use client";

import * as React from "react";
import Link from "next/link";
import {
  Badge,
  Button,
  Dialog,
  EmptyState,
  FormField,
  Input,
  PageHeader,
  ResponsiveTable,
  Select,
  useToast,
} from "@sms/ui";
import { SchoolAdminShell } from "./school-admin-shell";

interface StudentRow {
  id: string;
  studentNumber: string;
  firstName: string;
  lastName: string;
  gender: string;
  classId: string | null;
  isActive: boolean;
}

interface ClassItem {
  id: string;
  name: string;
}

export function StudentsManager({
  schoolName,
  userName,
  initialStudents,
  classes,
}: {
  schoolName: string;
  userName: string;
  initialStudents: StudentRow[];
  classes: ClassItem[];
}) {
  const { toast } = useToast();
  const [students, setStudents] = React.useState(initialStudents);
  const [search, setSearch] = React.useState("");
  const [classId, setClassId] = React.useState("");
  const [page, setPage] = React.useState(1);
  const [addOpen, setAddOpen] = React.useState(false);

  // Add form
  const [studentNumber, setStudentNumber] = React.useState("");
  const [firstName, setFirstName] = React.useState("");
  const [lastName, setLastName] = React.useState("");
  const [gender, setGender] = React.useState<"male" | "female">("female");
  const [newClassId, setNewClassId] = React.useState(classes[0]?.id || "");
  const [guardianName, setGuardianName] = React.useState("");
  const [guardianPhone, setGuardianPhone] = React.useState("");
  const [saving, setSaving] = React.useState(false);

  const classMap = React.useMemo(
    () => new Map(classes.map((c) => [c.id, c.name])),
    [classes]
  );

  async function loadStudents(nextPage = 1) {
    const params = new URLSearchParams();
    if (search.trim()) params.set("q", search.trim());
    if (classId) params.set("classId", classId);
    params.set("page", String(nextPage));

    const res = await fetch(`/api/admin/students?${params.toString()}`);
    if (res.ok) {
      const data = await res.json();
      setStudents(data.students);
      setPage(nextPage);
    }
  }

  async function handleAddStudent(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/admin/students", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentNumber,
          firstName,
          lastName,
          gender,
          classId: newClassId,
          guardianName,
          guardianPhone,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast(data.error || "Could not add student.", "error");
        return;
      }
      setAddOpen(false);
      setStudentNumber("");
      setFirstName("");
      setLastName("");
      setGuardianName("");
      setGuardianPhone("");
      toast(`Student added. Login PIN: ${data.generatedPin}`, "success");
      await loadStudents(1);
    } finally {
      setSaving(false);
    }
  }

  async function handleResetPin(studentId: string) {
    const res = await fetch("/api/admin/students", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ studentId }),
    });
    const data = await res.json();
    if (!res.ok) {
      toast(data.error || "Could not reset PIN.", "error");
      return;
    }
    toast(`New PIN: ${data.newPin} (old sessions signed out)`, "success");
  }

  return (
    <SchoolAdminShell schoolName={schoolName} userName={userName}>
      <PageHeader
        title="Students"
        description="Search students, add records, or import from Excel or CSV."
        action={
          <div className="flex flex-wrap gap-2">
            <Link href="/admin/students/import">
              <Button variant="secondary">Import from Excel</Button>
            </Link>
            <Button onClick={() => setAddOpen(true)}>Add student</Button>
          </div>
        }
      />

      <div className="mb-4 flex flex-col gap-3 sm:flex-row">
        <Input
          placeholder="Search name or student number..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="sm:max-w-xs"
        />
        <Select
          value={classId}
          onChange={(e) => setClassId(e.target.value)}
          className="sm:max-w-xs"
        >
          <option value="">All classes</option>
          {classes.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </Select>
        <Button variant="secondary" onClick={() => loadStudents(1)}>
          Filter
        </Button>
      </div>

      <ResponsiveTable
        data={students}
        getRowKey={(row) => row.id}
        emptyState={
          <EmptyState
            message="No students found. Add a student or import a class list."
            action={
              <Link href="/admin/students/import">
                <Button>Import from Excel</Button>
              </Link>
            }
          />
        }
        columns={[
          {
            key: "number",
            header: "Student number",
            render: (row) => row.studentNumber,
          },
          {
            key: "name",
            header: "Name",
            render: (row) => `${row.firstName} ${row.lastName}`,
          },
          {
            key: "class",
            header: "Class",
            render: (row) =>
              (row.classId && classMap.get(row.classId)) || "Unassigned",
          },
          {
            key: "status",
            header: "Status",
            render: (row) => (
              <Badge variant={row.isActive ? "success" : "neutral"}>
                {row.isActive ? "Active" : "Inactive"}
              </Badge>
            ),
          },
          {
            key: "actions",
            header: "Actions",
            numeric: true,
            render: (row) => (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => handleResetPin(row.id)}
              >
                Reset PIN
              </Button>
            ),
          },
        ]}
      />

      <div className="mt-4 flex items-center justify-between">
        <Button
          variant="secondary"
          size="sm"
          disabled={page <= 1}
          onClick={() => loadStudents(page - 1)}
        >
          Previous
        </Button>
        <span className="text-sm text-[var(--foreground-muted)]">
          Page {page}
        </span>
        <Button
          variant="secondary"
          size="sm"
          disabled={students.length < 25}
          onClick={() => loadStudents(page + 1)}
        >
          Next
        </Button>
      </div>

      <Dialog
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Add student"
      >
        <form onSubmit={handleAddStudent} className="space-y-3">
          <FormField id="st-num" label="Student number" required>
            <Input
              id="st-num"
              value={studentNumber}
              onChange={(e) => setStudentNumber(e.target.value)}
              required
            />
          </FormField>
          <div className="grid gap-3 sm:grid-cols-2">
            <FormField id="st-first" label="First name" required>
              <Input
                id="st-first"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                required
              />
            </FormField>
            <FormField id="st-last" label="Last name" required>
              <Input
                id="st-last"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                required
              />
            </FormField>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <FormField id="st-gender" label="Gender" required>
              <Select
                id="st-gender"
                value={gender}
                onChange={(e) => setGender(e.target.value as "male" | "female")}
              >
                <option value="female">Female</option>
                <option value="male">Male</option>
              </Select>
            </FormField>
            <FormField id="st-class" label="Class" required>
              <Select
                id="st-class"
                value={newClassId}
                onChange={(e) => setNewClassId(e.target.value)}
                required
              >
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </Select>
            </FormField>
          </div>
          <FormField id="st-gname" label="Guardian name" required>
            <Input
              id="st-gname"
              value={guardianName}
              onChange={(e) => setGuardianName(e.target.value)}
              required
            />
          </FormField>
          <FormField id="st-gphone" label="Guardian phone (Ghana)" required>
            <Input
              id="st-gphone"
              value={guardianPhone}
              onChange={(e) => setGuardianPhone(e.target.value)}
              placeholder="0241234567"
              required
            />
          </FormField>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setAddOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Saving..." : "Save student"}
            </Button>
          </div>
        </form>
      </Dialog>
    </SchoolAdminShell>
  );
}
