"use client";

import * as React from "react";
import Link from "next/link";
import {
  Badge,
  Button,
  Card,
  CardContent,
  Dialog,
  EmptyState,
  FormField,
  Input,
  PageHeader,
  ResponsiveTable,
  Select,
  useToast,
} from "@sms/ui";
import { TeacherShell } from "./teacher-shell";

interface OptionItem {
  id: string;
  name: string;
}

interface SubmissionStudent {
  id: string;
  firstName: string;
  lastName: string;
  studentIdNumber: string;
  status: "pending" | "working" | "submitted";
}

interface HomeworkRow {
  id: string;
  title: string;
  description: string | null;
  classId: string;
  subjectId: string;
  dueDate: string;
  attachmentUrl: string | null;
}

export function TeacherHomework({
  schoolName,
  userName,
  classes,
  subjects,
  initialAssignments,
}: {
  schoolName: string;
  userName: string;
  classes: OptionItem[];
  subjects: OptionItem[];
  initialAssignments: HomeworkRow[];
}) {
  const { toast } = useToast();
  const [assignments, setAssignments] = React.useState(initialAssignments);
  const [filterClassId, setFilterClassId] = React.useState("");
  const [open, setOpen] = React.useState(false);
  const [postStep, setPostStep] = React.useState<1 | 2>(1);
  const [submissionsTarget, setSubmissionsTarget] =
    React.useState<HomeworkRow | null>(null);
  const [submissionRows, setSubmissionRows] = React.useState<
    SubmissionStudent[]
  >([]);
  const [loadingSubs, setLoadingSubs] = React.useState(false);
  const [markingStudentId, setMarkingStudentId] = React.useState<string | null>(
    null
  );

  const [classId, setClassId] = React.useState(classes[0]?.id || "");
  const [subjectId, setSubjectId] = React.useState(subjects[0]?.id || "");
  const [title, setTitle] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [dueDate, setDueDate] = React.useState(
    new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10)
  );
  const [attachmentUrl, setAttachmentUrl] = React.useState<string | null>(null);
  const [createAssessment, setCreateAssessment] = React.useState(true);
  const [maxMark, setMaxMark] = React.useState("20");
  const [uploading, setUploading] = React.useState(false);

  const classMap = new Map(classes.map((c) => [c.id, c.name]));
  const subjectMap = new Map(subjects.map((s) => [s.id, s.name]));

  const filtered = filterClassId
    ? assignments.filter((a) => a.classId === filterClassId)
    : assignments;

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/teacher/uploads", {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) {
        toast(data.error || "File upload failed.", "error");
        return;
      }
      setAttachmentUrl(data.url);
      toast("File attached.", "success");
    } finally {
      setUploading(false);
    }
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/teacher/homework", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        classId,
        subjectId,
        title,
        description,
        dueDate,
        attachmentUrl,
        createAssessment,
        maxMark: Number(maxMark) || 20,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      toast(data.error || "Could not post homework.", "error");
      return;
    }
    setOpen(false);
    setPostStep(1);
    setTitle("");
    setDescription("");
    setAttachmentUrl(null);
    setAssignments((prev) => [data.assignment, ...prev]);
    toast("Homework posted.", "success");
  }

  async function openSubmissions(assignment: HomeworkRow) {
    setSubmissionsTarget(assignment);
    setLoadingSubs(true);
    try {
      const res = await fetch(
        `/api/teacher/homework?assignmentId=${encodeURIComponent(assignment.id)}`
      );
      const data = await res.json();
      if (!res.ok) {
        toast(data.error || "Could not load submissions.", "error");
        setSubmissionRows([]);
        return;
      }
      setSubmissionRows(data.students || []);
    } finally {
      setLoadingSubs(false);
    }
  }

  async function markStudentSubmitted(studentId: string) {
    if (!submissionsTarget) return;
    setMarkingStudentId(studentId);
    try {
      const res = await fetch("/api/teacher/homework", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          assignmentId: submissionsTarget.id,
          studentId,
          status: "submitted",
        }),
      });
      if (!res.ok) {
        toast("Could not mark submitted.", "error");
        return;
      }
      setSubmissionRows((prev) =>
        prev.map((row) =>
          row.id === studentId ? { ...row, status: "submitted" } : row
        )
      );
      toast("Student marked as submitted for marking.", "success");
    } finally {
      setMarkingStudentId(null);
    }
  }

  async function handleDelete(id: string) {
    const res = await fetch(`/api/teacher/homework?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setAssignments((prev) => prev.filter((a) => a.id !== id));
      toast("Homework deleted.", "success");
    }
  }

  return (
    <TeacherShell schoolName={schoolName} userName={userName}>
      <PageHeader
        title="Homework"
        description="Post assignments with instructions, due dates, and picture or PDF attachments."
        action={
          <Button
            onClick={() => {
              setPostStep(1);
              setOpen(true);
            }}
            disabled={classes.length === 0 || subjects.length === 0}
          >
            Post homework
          </Button>
        }
      />

      {classes.length === 0 ? (
        <EmptyState message="No classes have been assigned to you yet. Contact your school administrator." />
      ) : (
        <div className="space-y-4">
          <Card>
            <CardContent className="p-4 flex items-center gap-4">
              <FormField id="hw-filter" label="Filter by class">
                <Select
                  id="hw-filter"
                  value={filterClassId}
                  onChange={(e) => setFilterClassId(e.target.value)}
                  className="max-w-xs"
                >
                  <option value="">All my classes</option>
                  {classes.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </Select>
              </FormField>
            </CardContent>
          </Card>

          <ResponsiveTable
            data={filtered}
            getRowKey={(a) => a.id}
            emptyState={
              <EmptyState
                message="No homework posted yet."
                action={
                  <Button
                    onClick={() => {
                      setPostStep(1);
                      setOpen(true);
                    }}
                  >
                    Post homework
                  </Button>
                }
              />
            }
            columns={[
              {
                key: "title",
                header: "Assignment",
                render: (a) => (
                  <div>
                    <div className="font-semibold">{a.title}</div>
                    {a.description ? (
                      <div className="text-xs text-[var(--foreground-muted)] line-clamp-2">
                        {a.description}
                      </div>
                    ) : null}
                  </div>
                ),
              },
              {
                key: "class",
                header: "Class",
                render: (a) => classMap.get(a.classId) || "-",
              },
              {
                key: "subject",
                header: "Subject",
                render: (a) => subjectMap.get(a.subjectId) || "-",
              },
              { key: "due", header: "Due date", render: (a) => a.dueDate },
              {
                key: "file",
                header: "Attachment",
                render: (a) =>
                  a.attachmentUrl ? (
                    <a
                      href={a.attachmentUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-sm font-semibold text-[var(--primary)] underline"
                    >
                      View file
                    </a>
                  ) : (
                    "-"
                  ),
              },
              {
                key: "actions",
                header: "Actions",
                numeric: true,
                render: (a) => (
                  <div className="flex flex-wrap justify-end gap-2">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => openSubmissions(a)}
                    >
                      Submissions
                    </Button>
                    <Link
                      href={`/teacher/scores?classId=${a.classId}&subjectId=${a.subjectId}`}
                    >
                      <Button variant="secondary" size="sm">
                        Enter scores
                      </Button>
                    </Link>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => handleDelete(a.id)}
                    >
                      Delete
                    </Button>
                  </div>
                ),
              },
            ]}
          />
        </div>
      )}

      <Dialog
        open={open}
        onClose={() => {
          setOpen(false);
          setPostStep(1);
        }}
        title={`Post homework (Step ${postStep} of 2)`}
      >
        <form onSubmit={handleCreate} className="space-y-3">
          {postStep === 1 ? (
            <>
              <div className="grid gap-3 sm:grid-cols-2">
                <FormField id="hw-cls" label="Class">
                  <Select
                    id="hw-cls"
                    value={classId}
                    onChange={(e) => setClassId(e.target.value)}
                  >
                    {classes.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </Select>
                </FormField>
                <FormField id="hw-sub" label="Subject">
                  <Select
                    id="hw-sub"
                    value={subjectId}
                    onChange={(e) => setSubjectId(e.target.value)}
                  >
                    {subjects.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </Select>
                </FormField>
              </div>
              <FormField id="hw-title" label="Title" required>
                <Input
                  id="hw-title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                />
              </FormField>
              <FormField id="hw-desc" label="Instructions">
                <textarea
                  id="hw-desc"
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--surface)] p-3 text-base"
                />
              </FormField>
              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => {
                    setOpen(false);
                    setPostStep(1);
                  }}
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  disabled={!title.trim()}
                  onClick={() => setPostStep(2)}
                >
                  Next
                </Button>
              </div>
            </>
          ) : (
            <>
              <FormField id="hw-due" label="Due date" required>
                <Input
                  id="hw-due"
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  required
                />
              </FormField>
              <FormField
                id="hw-file"
                label="Attach picture or PDF (optional)"
                hint="JPG, PNG, WebP, or PDF up to 10 MB"
              >
                <input
                  id="hw-file"
                  type="file"
                  accept="image/jpeg,image/png,image/webp,application/pdf"
                  disabled={uploading}
                  onChange={handleFileUpload}
                  className="block w-full text-sm text-[var(--foreground-muted)]"
                />
                {attachmentUrl ? (
                  <p className="mt-1 text-xs text-[var(--success)]">
                    Attached:{" "}
                    <a
                      href={attachmentUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="underline"
                    >
                      Preview file
                    </a>
                  </p>
                ) : null}
              </FormField>
              <div className="space-y-2 pt-1">
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={createAssessment}
                    onChange={(e) => setCreateAssessment(e.target.checked)}
                  />
                  Add to Enter Scores automatically for grading
                </label>
                {createAssessment ? (
                  <FormField id="hw-max" label="Maximum mark">
                    <Input
                      id="hw-max"
                      type="number"
                      min={1}
                      max={1000}
                      value={maxMark}
                      onChange={(e) => setMaxMark(e.target.value)}
                      className="max-w-[140px]"
                    />
                  </FormField>
                ) : null}
              </div>
              <div className="flex justify-between gap-2 pt-2">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setPostStep(1)}
                >
                  Back
                </Button>
                <Button type="submit" disabled={uploading}>
                  {uploading ? "Uploading..." : "Post"}
                </Button>
              </div>
            </>
          )}
        </form>
      </Dialog>

      <Dialog
        open={Boolean(submissionsTarget)}
        onClose={() => setSubmissionsTarget(null)}
        title={
          submissionsTarget
            ? `Submissions: ${submissionsTarget.title}`
            : "Submissions"
        }
      >
        {loadingSubs ? (
          <p className="text-sm text-[var(--foreground-muted)]">
            Loading students...
          </p>
        ) : submissionRows.length === 0 ? (
          <p className="text-sm text-[var(--foreground-muted)]">
            No active students in this class.
          </p>
        ) : (
          <div className="space-y-2">
            {submissionRows.map((st) => {
              const badgeVariant =
                st.status === "submitted"
                  ? "success"
                  : st.status === "working"
                    ? "primary"
                    : "warning";
              const badgeLabel =
                st.status === "submitted"
                  ? "Submitted for marking"
                  : st.status === "working"
                    ? "Working on it"
                    : "Pending";
              return (
                <div
                  key={st.id}
                  className="flex items-center justify-between gap-2 rounded-[var(--radius-sm)] border border-[var(--border)] p-2.5"
                >
                  <div>
                    <div className="text-sm font-semibold">
                      {st.lastName}, {st.firstName}
                    </div>
                    <div className="text-xs text-[var(--foreground-muted)]">
                      {st.studentIdNumber}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={badgeVariant}>{badgeLabel}</Badge>
                    {st.status !== "submitted" ? (
                      <Button
                        size="sm"
                        disabled={markingStudentId === st.id}
                        onClick={() => markStudentSubmitted(st.id)}
                      >
                        {markingStudentId === st.id
                          ? "Saving..."
                          : "Mark submitted"}
                      </Button>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Dialog>
    </TeacherShell>
  );
}
