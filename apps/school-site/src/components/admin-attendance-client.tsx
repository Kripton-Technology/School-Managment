"use client";

import * as React from "react";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  FormField,
  Input,
  PageHeader,
  ResponsiveTable,
  Select,
} from "@sms/ui";
import { SchoolAdminShell } from "./school-admin-shell";

interface AttendanceRow {
  id: string;
  studentNumber: string;
  studentName: string;
  className: string;
  status: string;
  markedAt: string;
}

export function AdminAttendanceClient({
  schoolName,
  userName,
  classes,
}: {
  schoolName: string;
  userName: string;
  classes: Array<{ id: string; name: string }>;
}) {
  const [classId, setClassId] = React.useState("");
  const [date, setDate] = React.useState(new Date().toISOString().slice(0, 10));
  const [rows, setRows] = React.useState<AttendanceRow[]>([]);
  const [loading, setLoading] = React.useState(false);

  const load = React.useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ date });
      if (classId) params.set("classId", classId);
      const res = await fetch(`/api/admin/attendance?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setRows(data.rows);
      }
    } finally {
      setLoading(false);
    }
  }, [classId, date]);

  React.useEffect(() => {
    load();
  }, [load]);

  const presentCount = rows.filter((r) => r.status === "present").length;
  const absentCount = rows.filter((r) => r.status === "absent").length;
  const lateCount = rows.filter((r) => r.status === "late").length;

  return (
    <SchoolAdminShell schoolName={schoolName} userName={userName}>
      <PageHeader
        title="Student attendance"
        description="View daily attendance records and timestamps across all classes."
      />

      <div className="space-y-6">
        <Card>
          <CardContent className="p-4 grid gap-4 sm:grid-cols-3 items-end">
            <FormField id="aa-cls" label="Class">
              <Select
                id="aa-cls"
                value={classId}
                onChange={(e) => setClassId(e.target.value)}
              >
                <option value="">All classes</option>
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </Select>
            </FormField>
            <FormField id="aa-date" label="Date">
              <Input
                id="aa-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </FormField>
            <Button variant="secondary" onClick={load} disabled={loading}>
              {loading ? "Loading..." : "Refresh"}
            </Button>
          </CardContent>
        </Card>

        <div className="grid gap-4 sm:grid-cols-3">
          <Card>
            <CardHeader>
              <CardDescription>Present</CardDescription>
              <CardTitle className="text-2xl tabular-nums">
                {presentCount}
              </CardTitle>
            </CardHeader>
            <CardContent />
          </Card>
          <Card>
            <CardHeader>
              <CardDescription>Absent</CardDescription>
              <CardTitle className="text-2xl tabular-nums">
                {absentCount}
              </CardTitle>
            </CardHeader>
            <CardContent />
          </Card>
          <Card>
            <CardHeader>
              <CardDescription>Late</CardDescription>
              <CardTitle className="text-2xl tabular-nums">
                {lateCount}
              </CardTitle>
            </CardHeader>
            <CardContent />
          </Card>
        </div>

        <ResponsiveTable
          data={rows}
          getRowKey={(r) => r.id}
          emptyState={
            <EmptyState message="No attendance recorded for this date and class filter." />
          }
          columns={[
            { key: "num", header: "Student ID", render: (r) => r.studentNumber },
            { key: "name", header: "Student", render: (r) => r.studentName },
            { key: "cls", header: "Class", render: (r) => r.className },
            {
              key: "status",
              header: "Status",
              render: (r) => (
                <Badge
                  variant={
                    r.status === "present"
                      ? "success"
                      : r.status === "absent"
                        ? "error"
                        : "warning"
                  }
                >
                  {r.status}
                </Badge>
              ),
            },
            {
              key: "time",
              header: "Marked at",
              render: (r) => new Date(r.markedAt).toLocaleTimeString(),
            },
          ]}
        />
      </div>
    </SchoolAdminShell>
  );
}
