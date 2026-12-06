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
  PageHeader,
  useToast,
} from "@sms/ui";
import { StudentParentShell } from "./student-parent-shell";

interface HomeworkItem {
  id: string;
  title: string;
  description: string | null;
  subject: string;
  dueDate: string;
  attachmentUrl: string | null;
}

export function StudentHomeworkClient({
  schoolName,
  userName,
  homework,
  statusMap,
}: {
  schoolName: string;
  userName: string;
  homework: HomeworkItem[];
  statusMap: Record<string, "working" | "submitted">;
}) {
  const { toast } = useToast();
  const [statuses, setStatuses] = React.useState<
    Record<string, "working" | "submitted">
  >(() => ({ ...statusMap }));
  const [busyId, setBusyId] = React.useState<string | null>(null);

  async function markWorking(assignmentId: string) {
    setBusyId(assignmentId);
    try {
      const res = await fetch("/api/student/homework", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ assignmentId }),
      });
      if (!res.ok) {
        toast("Could not update homework status.", "error");
        return;
      }
      const data = await res.json();
      setStatuses((prev) => ({
        ...prev,
        [assignmentId]: data.status === "submitted" ? "submitted" : "working",
      }));
      toast("Marked as viewed & working on it.", "success");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <StudentParentShell mode="student" schoolName={schoolName} userName={userName}>
      <PageHeader
        title="My homework"
        description="View instructions, open attached files, and let your teacher know you are working on it."
      />

      {homework.length === 0 ? (
        <EmptyState message="No homework assigned yet." />
      ) : (
        <div className="space-y-4">
          {homework.map((h) => {
            const status = statuses[h.id];
            const badgeVariant =
              status === "submitted"
                ? "success"
                : status === "working"
                  ? "primary"
                  : "warning";
            const badgeLabel =
              status === "submitted"
                ? "Submitted for marking"
                : status === "working"
                  ? "Working on it"
                  : "Pending";
            return (
              <Card key={h.id}>
                <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <CardTitle>{h.title}</CardTitle>
                      <Badge variant={badgeVariant}>{badgeLabel}</Badge>
                    </div>
                    <CardDescription>
                      {h.subject} · Due {h.dueDate}
                    </CardDescription>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {h.attachmentUrl ? (
                      <a
                        href={h.attachmentUrl}
                        target="_blank"
                        rel="noreferrer"
                      >
                        <Button variant="secondary" size="sm">
                          View attachment
                        </Button>
                      </a>
                    ) : null}
                    {!status ? (
                      <Button
                        size="sm"
                        disabled={busyId === h.id}
                        onClick={() => markWorking(h.id)}
                      >
                        {busyId === h.id ? "Saving..." : "Viewed & working on it"}
                      </Button>
                    ) : null}
                  </div>
                </CardHeader>
                {h.description ? (
                  <CardContent className="pt-2 text-sm text-[var(--foreground-muted)] whitespace-pre-line">
                    {h.description}
                  </CardContent>
                ) : null}
              </Card>
            );
          })}
        </div>
      )}
    </StudentParentShell>
  );
}
