"use client";

import * as React from "react";
import { Badge, Button, PageHeader, ResponsiveTable, useToast } from "@sms/ui";
import { SchoolAdminShell } from "./school-admin-shell";

interface ClassPublishRow {
  id: string;
  name: string;
  resultsPublished: boolean;
}

export function AdminResultsManager({
  schoolName,
  userName,
  termName,
  initialClasses,
}: {
  schoolName: string;
  userName: string;
  termName: string;
  initialClasses: ClassPublishRow[];
}) {
  const { toast } = useToast();
  const [classes, setClasses] = React.useState(initialClasses);
  const [busyId, setBusyId] = React.useState<string | null>(null);

  async function publishClass(classId: string) {
    setBusyId(classId);
    try {
      const res = await fetch("/api/admin/results", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "publish_class", classId }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast(data.error || "Could not publish results.", "error");
        return;
      }
      setClasses((prev) =>
        prev.map((c) =>
          c.id === classId ? { ...c, resultsPublished: true } : c
        )
      );
      toast(`Published results for ${data.count} students.`, "success");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <SchoolAdminShell schoolName={schoolName} userName={userName}>
      <PageHeader
        title="Results publishing"
        description={`${termName} · Publish class by class to pre-compute report cards and flatten result-day traffic.`}
      />

      <ResponsiveTable
        data={classes}
        getRowKey={(c) => c.id}
        columns={[
          { key: "name", header: "Class", render: (c) => c.name },
          {
            key: "status",
            header: "Status",
            render: (c) => (
              <Badge variant={c.resultsPublished ? "success" : "neutral"}>
                {c.resultsPublished ? "Published" : "Draft"}
              </Badge>
            ),
          },
          {
            key: "actions",
            header: "Action",
            numeric: true,
            render: (c) => (
              <Button
                size="sm"
                variant={c.resultsPublished ? "secondary" : "primary"}
                disabled={busyId === c.id}
                onClick={() => publishClass(c.id)}
              >
                {busyId === c.id
                  ? "Computing..."
                  : c.resultsPublished
                    ? "Recompute & publish"
                    : "Approve & publish"}
              </Button>
            ),
          },
        ]}
      />
    </SchoolAdminShell>
  );
}
