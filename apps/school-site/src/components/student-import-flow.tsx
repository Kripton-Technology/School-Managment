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
  FormField,
  PageHeader,
  ResponsiveTable,
  Select,
  useToast,
} from "@sms/ui";
import type {
  ProblemStudentRow,
  StudentImportPreview,
} from "@sms/shared";
import { SchoolAdminShell } from "./school-admin-shell";

const IMPORT_CHUNK_SIZE = 200;

interface PastJob {
  id: string;
  fileName: string;
  uploadedByName: string;
  totalRows: number;
  createdCount: number;
  updatedCount: number;
  errorCount: number;
  status: string;
  hasPinSheet: boolean;
  createdAt: string;
}

export function StudentImportFlow({
  schoolName,
  userName,
  initialJobs,
  apiBase = "/api/admin/students/import",
  backHref = "/admin/students",
  useShell = true,
}: {
  schoolName: string;
  userName: string;
  initialJobs: PastJob[];
  apiBase?: string;
  backHref?: string;
  useShell?: boolean;
}) {
  const { toast } = useToast();
  const [jobs, setJobs] = React.useState(initialJobs);
  const [duplicateMode, setDuplicateMode] = React.useState<"skip" | "update">(
    "skip"
  );
  const [preview, setPreview] = React.useState<StudentImportPreview | null>(
    null
  );
  const [fileName, setFileName] = React.useState("");
  const [stage, setStage] = React.useState<
    "upload" | "preview" | "progress" | "done"
  >("upload");
  const [processed, setProcessed] = React.useState(0);
  const [totalToProcess, setTotalToProcess] = React.useState(0);
  const [activeJobId, setActiveJobId] = React.useState<string | null>(null);
  const [summary, setSummary] = React.useState({ created: 0, updated: 0 });
  const [busy, setBusy] = React.useState(false);

  async function refreshJobs() {
    const res = await fetch(apiBase);
    if (res.ok) {
      const data = await res.json();
      setJobs(data.jobs);
    }
  }

  async function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("duplicateMode", duplicateMode);

      const res = await fetch(apiBase, { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        toast(data.error || "Could not read file.", "error");
        return;
      }
      setPreview(data.preview);
      setFileName(data.fileName);
      setStage("preview");
    } finally {
      setBusy(false);
    }
  }

  function downloadProblemsCsv(problems: ProblemStudentRow[]) {
    const header = "Row number,Student number,Error";
    const lines = problems.map(
      (p) => `${p.rowNumber},"${p.studentNumber}","${p.message.replace(/"/g, '""')}"`
    );
    const blob = new Blob([[header, ...lines].join("\n")], {
      type: "text/csv;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "import-problems.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  async function startImport() {
    if (!preview) return;
    const rowsToImport = [...preview.readyRows, ...preview.updateRows];
    if (rowsToImport.length === 0) {
      toast("No ready rows to import.", "error");
      return;
    }

    setBusy(true);
    setStage("progress");
    setProcessed(0);
    setTotalToProcess(rowsToImport.length);

    try {
      const startRes = await fetch(apiBase, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "start",
          fileName,
          duplicateMode,
          totalRows: rowsToImport.length,
          problemRows: preview.problemRows,
        }),
      });
      const startData = await startRes.json();
      if (!startRes.ok) {
        toast(startData.error || "Could not start import.", "error");
        setStage("preview");
        return;
      }

      const jobId = startData.jobId as string;
      setActiveJobId(jobId);

      let latestCreated = 0;
      let latestUpdated = 0;

      for (let i = 0; i < rowsToImport.length; i += IMPORT_CHUNK_SIZE) {
        const chunk = rowsToImport.slice(i, i + IMPORT_CHUNK_SIZE);
        const isFinal = i + IMPORT_CHUNK_SIZE >= rowsToImport.length;

        const chunkRes = await fetch(apiBase, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "chunk",
            jobId,
            rows: chunk,
            isFinal,
          }),
        });
        const chunkData = await chunkRes.json();
        if (!chunkRes.ok) {
          toast(chunkData.error || "Import interrupted.", "error");
          return;
        }
        setProcessed(chunkData.processed);
        latestCreated = chunkData.created;
        latestUpdated = chunkData.updated;
      }

      setSummary({ created: latestCreated, updated: latestUpdated });
      setStage("done");
      await refreshJobs();
      toast("Student import complete.", "success");
    } finally {
      setBusy(false);
    }
  }

  async function handleRollback(jobId: string) {
    const res = await fetch(`${apiBase}/${jobId}/rollback`, { method: "POST" });
    const data = await res.json();
    if (!res.ok) {
      toast(data.error || "Rollback failed.", "error");
      return;
    }
    toast(`Rolled back ${data.removedCount} students.`, "success");
    await refreshJobs();
  }

  const content = (
    <div className="space-y-6">
      <PageHeader
        title="Import students"
        description="Upload an Excel or CSV file, check for problems, and generate class PIN sheets."
        action={
          <a href={`${apiBase}/template`}>
            <Button variant="secondary">Download template</Button>
          </a>
        }
      />

      {stage === "upload" ? (
        <Card>
          <CardHeader>
            <CardTitle>Upload student list</CardTitle>
            <CardDescription>
              Make sure classes exist first. Maximum 5,000 rows and 5 MB.
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-4 space-y-4">
            <FormField id="dup-mode" label="If student number already exists">
              <Select
                id="dup-mode"
                value={duplicateMode}
                onChange={(e) =>
                  setDuplicateMode(e.target.value as "skip" | "update")
                }
                className="max-w-xs"
              >
                <option value="skip">Skip existing rows</option>
                <option value="update">Update existing students</option>
              </Select>
            </FormField>

            <FormField id="import-file" label="Choose CSV or Excel file">
              <input
                id="import-file"
                type="file"
                accept=".csv,.xlsx,.xls"
                disabled={busy}
                onChange={handleFileSelect}
                className="block w-full text-base text-[var(--foreground-muted)]"
              />
            </FormField>
          </CardContent>
        </Card>
      ) : null}

      {stage === "preview" && preview ? (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-3">
            <Card>
              <CardHeader>
                <CardDescription>Ready to add</CardDescription>
                <CardTitle className="text-2xl tabular-nums">
                  {preview.readyRows.length}
                </CardTitle>
              </CardHeader>
              <CardContent />
            </Card>
            <Card>
              <CardHeader>
                <CardDescription>Will update</CardDescription>
                <CardTitle className="text-2xl tabular-nums">
                  {preview.updateRows.length}
                </CardTitle>
              </CardHeader>
              <CardContent />
            </Card>
            <Card>
              <CardHeader>
                <CardDescription>Has problems</CardDescription>
                <CardTitle className="text-2xl tabular-nums">
                  {preview.problemRows.length}
                </CardTitle>
              </CardHeader>
              <CardContent />
            </Card>
          </div>

          {preview.cleanedNamesCount > 0 ? (
            <p className="text-sm text-[var(--foreground-muted)]">
              Note: {preview.cleanedNamesCount} rows had extra spaces or
              capitalization cleaned up automatically.
            </p>
          ) : null}

          {preview.problemRows.length > 0 ? (
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle>Rows with problems</CardTitle>
                  <CardDescription>
                    Fix these in your spreadsheet or import only the ready rows.
                  </CardDescription>
                </div>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => downloadProblemsCsv(preview.problemRows)}
                >
                  Download problem rows
                </Button>
              </CardHeader>
              <CardContent className="pt-4">
                <ResponsiveTable
                  data={preview.problemRows.slice(0, 50)}
                  getRowKey={(r) => `${r.rowNumber}-${r.studentNumber}`}
                  columns={[
                    {
                      key: "row",
                      header: "Row",
                      numeric: true,
                      render: (r) => r.rowNumber,
                    },
                    {
                      key: "stu",
                      header: "Student number",
                      render: (r) => r.studentNumber,
                    },
                    {
                      key: "msg",
                      header: "Problem",
                      render: (r) => r.message,
                    },
                  ]}
                />
              </CardContent>
            </Card>
          ) : null}

          <div className="flex items-center justify-end gap-2">
            <Button
              variant="secondary"
              onClick={() => {
                setPreview(null);
                setStage("upload");
              }}
            >
              Cancel
            </Button>
            <Button
              disabled={
                busy ||
                preview.readyRows.length + preview.updateRows.length === 0
              }
              onClick={startImport}
            >
              Import ready rows
            </Button>
          </div>
        </div>
      ) : null}

      {stage === "progress" ? (
        <Card>
          <CardHeader>
            <CardTitle>Importing students</CardTitle>
            <CardDescription>
              {processed} of {totalToProcess} students processed
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-4">
            <div className="h-3 w-full rounded-[var(--radius-sm)] bg-[var(--surface-muted)] overflow-hidden">
              <div
                className="h-full bg-[var(--primary)] transition-all"
                style={{
                  width: `${
                    totalToProcess > 0
                      ? Math.round((processed / totalToProcess) * 100)
                      : 0
                  }%`,
                }}
              />
            </div>
          </CardContent>
        </Card>
      ) : null}

      {stage === "done" ? (
        <Card>
          <CardHeader>
            <CardTitle>Import complete</CardTitle>
            <CardDescription>
              {summary.created} students added, {summary.updated} updated.
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-4 flex flex-wrap gap-3">
            {activeJobId ? (
              <a href={`${apiBase}/${activeJobId}/pin-sheet`}>
                <Button>Download PIN sheet by class</Button>
              </a>
            ) : null}
            <Link href={backHref}>
              <Button variant="secondary">View students</Button>
            </Link>
          </CardContent>
        </Card>
      ) : null}

      {/* Past imports */}
      <Card>
        <CardHeader>
          <CardTitle>Past imports</CardTitle>
          <CardDescription>
            Imports can be rolled back within 7 days. PIN sheets are available
            once after import.
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-4">
          {jobs.length === 0 ? (
            <p className="text-sm text-[var(--foreground-muted)]">
              No imports yet.
            </p>
          ) : (
            <ResponsiveTable
              data={jobs}
              getRowKey={(j) => j.id}
              columns={[
                { key: "file", header: "File", render: (j) => j.fileName },
                {
                  key: "counts",
                  header: "Added / Updated",
                  numeric: true,
                  render: (j) => `${j.createdCount} / ${j.updatedCount}`,
                },
                {
                  key: "status",
                  header: "Status",
                  render: (j) => (
                    <Badge
                      variant={
                        j.status === "completed"
                          ? "success"
                          : j.status === "rolled_back"
                            ? "warning"
                            : "neutral"
                      }
                    >
                      {j.status}
                    </Badge>
                  ),
                },
                {
                  key: "actions",
                  header: "Actions",
                  numeric: true,
                  render: (j) => (
                    <div className="flex justify-end gap-2">
                      {j.hasPinSheet ? (
                        <a href={`${apiBase}/${j.id}/pin-sheet`}>
                          <Button variant="secondary" size="sm">
                            PIN sheet
                          </Button>
                        </a>
                      ) : null}
                      {j.status === "completed" ? (
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => handleRollback(j.id)}
                        >
                          Rollback
                        </Button>
                      ) : null}
                    </div>
                  ),
                },
              ]}
            />
          )}
        </CardContent>
      </Card>
    </div>
  );

  if (!useShell) return content;

  return (
    <SchoolAdminShell schoolName={schoolName} userName={userName}>
      {content}
    </SchoolAdminShell>
  );
}
