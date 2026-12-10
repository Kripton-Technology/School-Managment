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
  Dialog,
  PageHeader,
  ResponsiveTable,
  useToast,
} from "@sms/ui";
import { SchoolAdminShell } from "./school-admin-shell";

interface ClassPublishRow {
  id: string;
  name: string;
  resultsPublished: boolean;
  accessOpen: boolean;
  assessmentCount: number;
  submittedCount: number;
}

interface FeeStudentRow {
  id: string;
  studentNumber: string;
  firstName: string;
  lastName: string;
  paid: boolean;
  feeExempt: boolean;
  provider: string | null;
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
  hasActiveTerm,
  collectionMode,
  termAccessOpen,
  initialClasses,
}: {
  schoolName: string;
  userName: string;
  termName: string;
  hasActiveTerm: boolean;
  collectionMode: string;
  termAccessOpen: boolean;
  initialClasses: ClassPublishRow[];
}) {
  const { toast } = useToast();
  const [classes, setClasses] = React.useState(initialClasses);
  const [busyId, setBusyId] = React.useState<string | null>(null);
  const [previewClassName, setPreviewClassName] = React.useState<string | null>(
    null
  );
  const [previewRows, setPreviewRows] = React.useState<PreviewResultRow[]>([]);

  // Fee payments modal
  const [feeClass, setFeeClass] = React.useState<ClassPublishRow | null>(null);
  const [feeStudents, setFeeStudents] = React.useState<FeeStudentRow[]>([]);
  const [loadingFees, setLoadingFees] = React.useState(false);
  const [markingId, setMarkingId] = React.useState<string | null>(null);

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

  async function openFeePayments(cls: ClassPublishRow) {
    setFeeClass(cls);
    setLoadingFees(true);
    try {
      const res = await fetch(
        `/api/admin/results?classId=${encodeURIComponent(cls.id)}`
      );
      const data = await res.json();
      if (!res.ok) {
        toast(data.error || "Could not load student fee status.", "error");
        setFeeStudents([]);
        return;
      }
      setFeeStudents(data.students || []);
    } finally {
      setLoadingFees(false);
    }
  }

  async function approveStudentPayment(
    studentId: string,
    mode: "paid" | "exempt"
  ) {
    setMarkingId(studentId);
    try {
      const res = await fetch("/api/admin/results", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          mode === "paid"
            ? { action: "mark_student_paid", studentId }
            : { action: "grant_exemption", studentId, reason: "School waiver" }
        ),
      });
      if (!res.ok) {
        toast("Could not approve payment.", "error");
        return;
      }
      setFeeStudents((prev) =>
        prev.map((s) =>
          s.id === studentId
            ? {
                ...s,
                paid: true,
                feeExempt: mode === "exempt",
                provider: mode === "paid" ? "school_direct" : "waiver",
              }
            : s
        )
      );
      toast(
        mode === "paid"
          ? "Student marked as paid — results unlocked."
          : "Fee exemption granted — results unlocked.",
        "success"
      );
    } finally {
      setMarkingId(null);
    }
  }

  async function toggleClassAccess(cls: ClassPublishRow) {
    setBusyId(cls.id);
    try {
      const next = !cls.accessOpen;
      const res = await fetch("/api/admin/results", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "toggle_class_access",
          classId: cls.id,
          accessOpen: next,
        }),
      });
      if (!res.ok) {
        toast("Could not update class access.", "error");
        return;
      }
      setClasses((prev) =>
        prev.map((c) => (c.id === cls.id ? { ...c, accessOpen: next } : c))
      );
      toast(
        next
          ? `Results opened for all students in ${cls.name}.`
          : `Class-wide access closed for ${cls.name}.`,
        "success"
      );
    } finally {
      setBusyId(null);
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
        description={`${termName} · Preview teacher scores, publish class results, and approve fee payments.`}
        action={
          <Link href="/admin/terms">
            <Button variant="secondary">Manage terms</Button>
          </Link>
        }
      />

      <div className="space-y-6">
        {!hasActiveTerm ? (
          <Card className="border-l-4 border-l-[var(--warning)]">
            <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="text-sm">
                <strong>No active term found.</strong> Add or activate a term so teachers can enter scores and you can publish results.
              </div>
              <Link href="/admin/terms" className="shrink-0">
                <Button size="sm">Add / activate term</Button>
              </Link>
            </CardContent>
          </Card>
        ) : null}

        {collectionMode === "school" ? (
          <Card className="border-l-4 border-l-[var(--primary)]">
            <CardContent className="p-4 text-sm text-[var(--foreground-muted)] space-y-1">
              <div className="font-semibold text-[var(--foreground)]">
                Direct school collection mode{" "}
                {termAccessOpen ? "(Term settlement open)" : "(Awaiting settlement)"}
              </div>
              <p>
                Use <strong>Fee payments</strong> on any class to mark individual students as paid once they pay the school, or click{" "}
                <strong>Open access</strong> on a class to unlock all students in that class at once.
              </p>
            </CardContent>
          </Card>
        ) : null}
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
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => openFeePayments(c)}
                  >
                    Fee payments
                  </Button>
                  {collectionMode === "school" ? (
                    <Button
                      size="sm"
                      variant={c.accessOpen ? "primary" : "secondary"}
                      disabled={busyId === c.id}
                      onClick={() => toggleClassAccess(c)}
                    >
                      {c.accessOpen ? "Access open" : "Open access"}
                    </Button>
                  ) : null}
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

      <Dialog
        open={Boolean(feeClass)}
        onClose={() => setFeeClass(null)}
        title={feeClass ? `Fee payments: ${feeClass.name}` : "Fee payments"}
        description="Approve direct school payments or grant exemptions to unlock individual student report cards."
      >
        {loadingFees ? (
          <p className="text-sm text-[var(--foreground-muted)]">
            Loading students...
          </p>
        ) : feeStudents.length === 0 ? (
          <p className="text-sm text-[var(--foreground-muted)]">
            No active students in this class.
          </p>
        ) : (
          <div className="space-y-2">
            {feeStudents.map((st) => (
              <div
                key={st.id}
                className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 rounded-lg border border-[var(--border)] p-3"
              >
                <div>
                  <div className="text-sm font-semibold">
                    {st.lastName}, {st.firstName}
                  </div>
                  <div className="text-xs text-[var(--foreground-muted)]">
                    {st.studentNumber}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant={st.paid ? "success" : "warning"}>
                    {st.feeExempt
                      ? "Exempt"
                      : st.paid
                        ? "Paid"
                        : "Not paid"}
                  </Badge>
                  {!st.paid ? (
                    <>
                      <Button
                        size="sm"
                        disabled={markingId === st.id}
                        onClick={() => approveStudentPayment(st.id, "paid")}
                      >
                        {markingId === st.id ? "Saving..." : "Mark paid"}
                      </Button>
                      <Button
                        size="sm"
                        variant="secondary"
                        disabled={markingId === st.id}
                        onClick={() => approveStudentPayment(st.id, "exempt")}
                      >
                        Exempt
                      </Button>
                    </>
                  ) : null}
                </div>
              </div>
            ))}
          </div>
        )}
      </Dialog>
    </SchoolAdminShell>
  );
}
