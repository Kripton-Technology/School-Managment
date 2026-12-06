"use client";

import * as React from "react";
import Link from "next/link";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  PageHeader,
  ResponsiveTable,
  useToast,
} from "@sms/ui";
import { SchoolAdminShell } from "./school-admin-shell";

interface ClassPublishRow {
  id: string;
  name: string;
  resultsPublished: boolean;
  assessmentCount: number;
  submittedCount: number;
}

interface PreviewResultRow {
  studentId: string;
  studentNumber: string;
  studentName: string;
  overallAveragePct: number;
  overallGrade: string;
  positionInClass: number;
  classSize: number;
  subjectBreakdown: Array<{
    subjectId: string;
    subjectName: string;
    classScore: number;
    examScore: number;
    totalScore: number;
    grade: string;
  }>;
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
  const [previewClassName, setPreviewClassName] = React.useState<string | null>(
    null
  );
  const [previewRows, setPreviewRows] = React.useState<PreviewResultRow[]>([]);

  async function previewClass(cls: ClassPublishRow) {
    setBusyId(cls.id);
    try {
      const res = await fetch("/api/admin/results", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "preview_class", classId: cls.id }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast(data.error || "Could not load preview.", "error");
        return;
      }
      setPreviewClassName(cls.name);
      setPreviewRows(data.results);
    } finally {
      setBusyId(null);
    }
  }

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

  async function unpublishClass(classId: string) {
    const res = await fetch("/api/admin/results", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "unpublish_class", classId }),
    });
    if (res.ok) {
      setClasses((prev) =>
        prev.map((c) =>
          c.id === classId ? { ...c, resultsPublished: false } : c
        )
      );
      toast("Class results unpublished.", "success");
    }
  }

  function exportPreviewCsv() {
    if (!previewClassName || previewRows.length === 0) return;
    const lines = [
      "Position,Student Number,Student Name,Average %,Grade",
      ...previewRows.map(
        (r) =>
          `"${r.positionInClass}/${r.classSize}","${r.studentNumber}","${r.studentName}","${r.overallAveragePct}%","${r.overallGrade}"`
      ),
    ];
    const blob = new Blob([lines.join("\n")], {
      type: "text/csv;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${previewClassName.toLowerCase().replace(/\s+/g, "-")}-results.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <SchoolAdminShell schoolName={schoolName} userName={userName}>
      <PageHeader
        title="Results review and publishing"
        description={`${termName} · Preview teacher scores before approving and publishing class results.`}
      />

      <div className="space-y-6">
        <ResponsiveTable
          data={classes}
          getRowKey={(c) => c.id}
          columns={[
            { key: "name", header: "Class", render: (c) => c.name },
            {
              key: "submissions",
              header: "Teacher assessments",
              render: (c) =>
                `${c.assessmentCount} total (${c.submittedCount} submitted)`,
            },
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
              header: "Actions",
              numeric: true,
              render: (c) => (
                <div className="flex flex-wrap justify-end gap-2">
                  <Button
                    size="sm"
                    variant="secondary"
                    disabled={busyId === c.id}
                    onClick={() => previewClass(c)}
                  >
                    Preview results
                  </Button>
                  <Button
                    size="sm"
                    variant={c.resultsPublished ? "secondary" : "primary"}
                    disabled={busyId === c.id}
                    onClick={() => publishClass(c.id)}
                  >
                    {busyId === c.id
                      ? "Computing..."
                      : c.resultsPublished
                        ? "Recompute"
                        : "Approve & publish"}
                  </Button>
                  {c.resultsPublished ? (
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => unpublishClass(c.id)}
                    >
                      Unpublish
                    </Button>
                  ) : null}
                </div>
              ),
            },
          ]}
        />

        {previewClassName ? (
          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-4">
              <div>
                <CardTitle>Preview: {previewClassName}</CardTitle>
                <CardDescription>
                  Calculated from teacher-entered class scores and exams.
                </CardDescription>
              </div>
              <div className="flex gap-2">
                <Button variant="secondary" size="sm" onClick={exportPreviewCsv}>
                  Export CSV
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setPreviewClassName(null)}
                >
                  Close
                </Button>
              </div>
            </CardHeader>
            <CardContent className="pt-4">
              <ResponsiveTable
                data={previewRows}
                getRowKey={(r) => r.studentId}
                columns={[
                  {
                    key: "pos",
                    header: "Pos",
                    numeric: true,
                    render: (r) => `${r.positionInClass}/${r.classSize}`,
                  },
                  {
                    key: "num",
                    header: "Student ID",
                    render: (r) => r.studentNumber,
                  },
                  {
                    key: "name",
                    header: "Student",
                    render: (r) => r.studentName,
                  },
                  {
                    key: "avg",
                    header: "Average",
                    numeric: true,
                    render: (r) => `${r.overallAveragePct}%`,
                  },
                  {
                    key: "grade",
                    header: "Grade",
                    render: (r) => r.overallGrade,
                  },
                  {
                    key: "report",
                    header: "Report Card",
                    numeric: true,
                    render: (r) => (
                      <Link href={`/results/${r.studentId}`}>
                        <Button variant="secondary" size="sm">
                          View card
                        </Button>
                      </Link>
                    ),
                  },
                ]}
              />
            </CardContent>
          </Card>
        ) : null}
      </div>
    </SchoolAdminShell>
  );
}
