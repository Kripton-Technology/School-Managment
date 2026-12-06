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
  pinUsed: boolean;
  lastLoginAt: string | null;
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
  const [addStep, setAddStep] = React.useState<1 | 2>(1);

  // Add form
  const [studentNumber, setStudentNumber] = React.useState("");
  const [firstName, setFirstName] = React.useState("");
  const [lastName, setLastName] = React.useState("");
  const [gender, setGender] = React.useState<"male" | "female">("female");
  const [newClassId, setNewClassId] = React.useState(classes[0]?.id || "");
  const [guardianName, setGuardianName] = React.useState("");
  const [guardianPhone, setGuardianPhone] = React.useState("");
  const [saving, setSaving] = React.useState(false);

  // Edit modal
  const [editing, setEditing] = React.useState<StudentRow | null>(null);

  // One-time PIN reveal modal
  const [pinReveal, setPinReveal] = React.useState<{
    studentNumber: string;
    studentName: string;
    pin: string;
    parentPhone?: string | null;
    parentTempPassword?: string | null;
  } | null>(null);

  // Parent password reveal modal
  const [parentPassReveal, setParentPassReveal] = React.useState<{
    studentName: string;
    parentName: string;
    parentPhone: string;
    password: string;
  } | null>(null);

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
      setAddStep(1);
      setPinReveal({
        studentNumber,
        studentName: `${firstName} ${lastName}`,
        pin: data.generatedPin,
        parentPhone: data.parentPhone,
        parentTempPassword: data.parentTempPassword,
      });
      setStudentNumber("");
      setFirstName("");
      setLastName("");
      setGuardianName("");
      setGuardianPhone("");
      await loadStudents(1);
    } finally {
      setSaving(false);
    }
  }

  async function handleUpdateStudent(e: React.FormEvent) {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      const res = await fetch("/api/admin/students", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentId: editing.id,
          firstName: editing.firstName,
          lastName: editing.lastName,
          classId: editing.classId,
          isActive: editing.isActive,
        }),
      });
      if (!res.ok) {
        toast("Could not update student.", "error");
        return;
      }
      setEditing(null);
      toast("Student updated.", "success");
      await loadStudents(page);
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
    setPinReveal({
      studentNumber: data.studentNumber,
      studentName: data.studentName,
      pin: data.newPin,
    });
    await loadStudents(page);
  }

  async function handleResetParentPassword(studentId: string) {
    const res = await fetch("/api/admin/students", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ studentId, action: "reset_parent_password" }),
    });
    const data = await res.json();
    if (!res.ok) {
      toast(data.error || "Could not reset parent password.", "error");
      return;
    }
    setParentPassReveal({
      studentName: data.studentName,
      parentName: data.parentName,
      parentPhone: data.parentPhone,
      password: data.newPassword,
    });
  }

  async function handleDelete(studentId: string) {
    const res = await fetch(`/api/admin/students?id=${encodeURIComponent(studentId)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      toast("Student removed.", "success");
      await loadStudents(page);
    }
  }

  function exportCsv() {
    const lines = [
      "Student Number,First Name,Last Name,Class,PIN Status,Account Status",
      ...students.map(
        (s) =>
          `"${s.studentNumber}","${s.firstName}","${s.lastName}","${(s.classId && classMap.get(s.classId)) || ""}","${s.pinUsed ? "Used" : "Unused"}","${s.isActive ? "Active" : "Inactive"}"`
      ),
    ];
    const blob = new Blob([lines.join("\n")], {
      type: "text/csv;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "students-list.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <SchoolAdminShell schoolName={schoolName} userName={userName}>
      <PageHeader
        title="Students"
        description="Manage student records, class transfers, and one-time PIN status."
        action={
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" onClick={exportCsv}>
              Export CSV
            </Button>
            <Link href="/admin/students/import">
              <Button variant="secondary">Import from Excel</Button>
            </Link>
            <Button
              onClick={() => {
                setAddStep(1);
                setAddOpen(true);
              }}
            >
              Add student
            </Button>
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
            header: "Student ID",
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
            key: "pin",
            header: "One-time PIN",
            render: (row) => (
              <Badge variant={row.pinUsed ? "success" : "warning"}>
                {row.pinUsed ? "Used" : "Unused"}
              </Badge>
            ),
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
              <div className="flex flex-wrap justify-end gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setEditing(row)}
                >
                  Edit
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => handleResetPin(row.id)}
                >
                  New PIN
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => handleResetParentPassword(row.id)}
                >
                  Parent pass
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => handleDelete(row.id)}
                >
                  Delete
                </Button>
              </div>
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

      {/* Add Student Dialog */}
      <Dialog
        open={addOpen}
        onClose={() => {
          setAddOpen(false);
          setAddStep(1);
        }}
        title={`Add student (Step ${addStep} of 2)`}
      >
        <form onSubmit={handleAddStudent} className="space-y-3">
          {addStep === 1 ? (
            <>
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
              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => {
                    setAddOpen(false);
                    setAddStep(1);
                  }}
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  disabled={
                    !studentNumber.trim() ||
                    !firstName.trim() ||
                    !lastName.trim() ||
                    !newClassId
                  }
                  onClick={() => setAddStep(2)}
                >
                  Next
                </Button>
              </div>
            </>
          ) : (
            <>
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
              <div className="flex justify-between gap-2 pt-2">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setAddStep(1)}
                >
                  Back
                </Button>
                <Button type="submit" disabled={saving}>
                  {saving ? "Saving..." : "Save student"}
                </Button>
              </div>
            </>
          )}
        </form>
      </Dialog>

      {/* Edit Student Dialog */}
      <Dialog
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title="Edit student"
      >
        {editing ? (
          <form onSubmit={handleUpdateStudent} className="space-y-3">
            <FormField id="ed-first" label="First name" required>
              <Input
                id="ed-first"
                value={editing.firstName}
                onChange={(e) =>
                  setEditing({ ...editing, firstName: e.target.value })
                }
                required
              />
            </FormField>
            <FormField id="ed-last" label="Last name" required>
              <Input
                id="ed-last"
                value={editing.lastName}
                onChange={(e) =>
                  setEditing({ ...editing, lastName: e.target.value })
                }
                required
              />
            </FormField>
            <FormField id="ed-cls" label="Class" required>
              <Select
                id="ed-cls"
                value={editing.classId || ""}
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
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={editing.isActive}
                onChange={(e) =>
                  setEditing({ ...editing, isActive: e.target.checked })
                }
              />
              Account active
            </label>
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

      {/* One-time PIN Reveal Dialog */}
      <Dialog
        open={Boolean(pinReveal)}
        onClose={() => setPinReveal(null)}
        title="Login credentials"
        description="Share these one-time credentials. The student PIN will change to Used after login."
        footer={<Button onClick={() => setPinReveal(null)}>Done</Button>}
      >
        {pinReveal ? (
          <div className="space-y-3">
            <div className="rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--background)] p-4 space-y-1 text-center">
              <div className="text-xs font-medium uppercase tracking-wide text-[var(--foreground-muted)]">
                Student one-time PIN
              </div>
              <div className="text-sm text-[var(--foreground-muted)]">
                {pinReveal.studentName} ({pinReveal.studentNumber})
              </div>
              <div className="text-3xl font-semibold tracking-widest tabular-nums">
                {pinReveal.pin}
              </div>
            </div>
            {pinReveal.parentTempPassword ? (
              <div className="rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--background)] p-4 space-y-1 text-center">
                <div className="text-xs font-medium uppercase tracking-wide text-[var(--foreground-muted)]">
                  Parent temporary password
                </div>
                <div className="text-sm text-[var(--foreground-muted)]">
                  Phone: {pinReveal.parentPhone}
                </div>
                <div className="text-2xl font-semibold tracking-widest tabular-nums">
                  {pinReveal.parentTempPassword}
                </div>
              </div>
            ) : null}
          </div>
        ) : null}
      </Dialog>

      {/* Parent Password Reveal Dialog */}
      <Dialog
        open={Boolean(parentPassReveal)}
        onClose={() => setParentPassReveal(null)}
        title="Parent login password"
        description="Share this phone number and temporary password with the parent or guardian."
        footer={<Button onClick={() => setParentPassReveal(null)}>Done</Button>}
      >
        {parentPassReveal ? (
          <div className="rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--background)] p-4 space-y-2 text-center">
            <div className="text-sm text-[var(--foreground-muted)]">
              {parentPassReveal.parentName} (for {parentPassReveal.studentName})
            </div>
            <div className="text-sm">Phone: {parentPassReveal.parentPhone}</div>
            <div className="text-3xl font-semibold tracking-widest tabular-nums">
              {parentPassReveal.password}
            </div>
          </div>
        ) : null}
      </Dialog>
    </SchoolAdminShell>
  );
}
