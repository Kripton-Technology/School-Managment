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
  submittedIds,
}: {
  schoolName: string;
  userName: string;
  homework: HomeworkItem[];
  submittedIds: string[];
}) {
  const { toast } = useToast();
  const [submitted, setSubmitted] = React.useState<Set<string>>(
    () => new Set(submittedIds)
  );
  const [busyId, setBusyId] = React.useState<string | null>(null);

  async function markSubmitted(assignmentId: string) {
    setBusyId(assignmentId);
    try {
      const res = await fetch("/api/student/homework", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ assignmentId }),
      });
      if (!res.ok) {
        toast("Could not mark homework submitted.", "error");
        return;
      }
      setSubmitted((prev) => new Set([...prev, assignmentId]));
      toast("Homework marked as submitted.", "success");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <StudentParentShell mode="student" schoolName={schoolName} userName={userName}>
      <PageHeader
        title="My homework"
        description="View instructions, open attached files, and mark assignments as submitted."
      />

      {homework.length === 0 ? (
        <EmptyState message="No homework assigned yet." />
      ) : (
        <div className="space-y-4">
          {homework.map((h) => {
            const isDone = submitted.has(h.id);
            return (
              <Card key={h.id}>
                <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <CardTitle>{h.title}</CardTitle>
                      <Badge variant={isDone ? "success" : "warning"}>
                        {isDone ? "Submitted" : "Pending"}
                      </Badge>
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
                    {!isDone ? (
                      <Button
                        size="sm"
                        disabled={busyId === h.id}
                        onClick={() => markSubmitted(h.id)}
                      >
                        {busyId === h.id ? "Saving..." : "Mark submitted"}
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
