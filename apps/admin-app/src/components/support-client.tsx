"use client";

import * as React from "react";
import {
  Button,
  Card,
  CardContent,
  FormField,
  Input,
  PageHeader,
  ResponsiveTable,
  Select,
  useToast,
} from "@sms/ui";

interface StudentMatch {
  id: string;
  studentNumber: string;
  firstName: string;
  lastName: string;
}

export function SupportClient({
  schools,
}: {
  schools: Array<{ id: string; name: string }>;
}) {
  const { toast } = useToast();
  const [schoolId, setSchoolId] = React.useState(schools[0]?.id || "");
  const [q, setQ] = React.useState("");
  const [students, setStudents] = React.useState<StudentMatch[]>([]);
  const [busy, setBusy] = React.useState(false);

  async function searchStudents(e: React.FormEvent) {
    e.preventDefault();
    if (!schoolId || !q.trim()) return;
    setBusy(true);
    try {
      const res = await fetch(
        `/api/support?schoolId=${encodeURIComponent(schoolId)}&q=${encodeURIComponent(q.trim())}`
      );
      const data = await res.json();
      if (!res.ok) {
        toast(data.error || "Search failed.", "error");
        return;
      }
      setStudents(data.students);
    } finally {
      setBusy(false);
    }
  }

  async function runAction(
    studentId: string,
    action: "reset_pin" | "unlock_term"
  ) {
    const res = await fetch("/api/support", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ schoolId, studentId, action }),
    });
    const data = await res.json();
    if (!res.ok) {
      toast(data.error || "Action failed.", "error");
      return;
    }
    if (action === "reset_pin") {
      toast(`New student PIN: ${data.newPin}`, "success");
    } else {
      toast("Term results unlocked for student.", "success");
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Support tools"
        description="Look up a student, reset their PIN, or unlock results after a confirmed payment."
      />

      <Card>
        <CardContent className="p-4">
          <form
            onSubmit={searchStudents}
            className="grid gap-3 sm:grid-cols-3 items-end"
          >
            <FormField id="sup-sch" label="School">
              <Select
                id="sup-sch"
                value={schoolId}
                onChange={(e) => setSchoolId(e.target.value)}
              >
                {schools.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </Select>
            </FormField>
            <FormField id="sup-q" label="Student name or ID">
              <Input
                id="sup-q"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="SCH-2026-001 or Kwame"
              />
            </FormField>
            <Button type="submit" disabled={busy || !schoolId}>
              {busy ? "Searching..." : "Search"}
            </Button>
          </form>
        </CardContent>
      </Card>

      {students.length > 0 ? (
        <ResponsiveTable
          data={students}
          getRowKey={(s) => s.id}
          columns={[
            {
              key: "num",
              header: "Student ID",
              render: (s) => s.studentNumber,
            },
            {
              key: "name",
              header: "Name",
              render: (s) => `${s.firstName} ${s.lastName}`,
            },
            {
              key: "actions",
              header: "Actions",
              numeric: true,
              render: (s) => (
                <div className="flex justify-end gap-2">
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => runAction(s.id, "reset_pin")}
                  >
                    Reset PIN
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => runAction(s.id, "unlock_term")}
                  >
                    Unlock term
                  </Button>
                </div>
              ),
            },
          ]}
        />
      ) : null}
    </div>
  );
}
