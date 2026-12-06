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

interface AllocationItem {
  classId: string;
  subjectId: string;
  subjectName: string;
}

interface AssessmentItem {
  id: string;
  title: string;
  type: string;
  maxMark: number;
  date: string;
  isVisible: boolean;
  submittedForReview: boolean;
}

interface StudentScoreRow {
  id: string;
  studentNumber: string;
  firstName: string;
  lastName: string;
}

export function TeacherScores({
  schoolName,
  userName,
  classes,
  subjects,
  allocations,
  initialClassId,
  initialSubjectId,
}: {
  schoolName: string;
  userName: string;
  classes: OptionItem[];
  subjects: OptionItem[];
  allocations: AllocationItem[];
  initialClassId?: string;
  initialSubjectId?: string;
}) {
  const { toast } = useToast();
  const [classId, setClassId] = React.useState(
    initialClassId && classes.some((c) => c.id === initialClassId)
      ? initialClassId
      : classes[0]?.id || ""
  );

  const availableSubjects = React.useMemo(() => {
    const classAllocs = allocations.filter((a) => a.classId === classId);
    if (classAllocs.length > 0) {
      return classAllocs.map((a) => ({ id: a.subjectId, name: a.subjectName }));
    }
    return subjects;
  }, [allocations, classId, subjects]);

  const [subjectId, setSubjectId] = React.useState(
    initialSubjectId && availableSubjects.some((s) => s.id === initialSubjectId)
      ? initialSubjectId
      : availableSubjects[0]?.id || ""
  );

  React.useEffect(() => {
    if (
      availableSubjects.length > 0 &&
      !availableSubjects.some((s) => s.id === subjectId)
    ) {
      setSubjectId(availableSubjects[0].id);
    }
  }, [availableSubjects, subjectId]);

  const [assessments, setAssessments] = React.useState<AssessmentItem[]>([]);
  const [assessmentId, setAssessmentId] = React.useState("");
  const [students, setStudents] = React.useState<StudentScoreRow[]>([]);
  const [marks, setMarks] = React.useState<Record<string, string>>({});
  const [reason, setReason] = React.useState("");
  const [needsReason, setNeedsReason] = React.useState(false);
  const [savedLabel, setSavedLabel] = React.useState("");
  const [saving, setSaving] = React.useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = React.useState(false);
  const [previewRows, setPreviewRows] = React.useState<
    Array<{
      studentId: string;
      studentNumber: string;
      studentName: string;
      classScore: number;
      examScore: number;
      totalScore: number;
      grade: string;
      position: number;
    }> | null
  >(null);

  // Create assessment dialog
  const [newOpen, setNewOpen] = React.useState(false);
  const [newTitle, setNewTitle] = React.useState("");
  const [newType, setNewType] = React.useState("class_test");
  const [newMaxMark, setNewMaxMark] = React.useState("20");
  const [newVisible, setNewVisible] = React.useState(true);

  const inputRefs = React.useRef<Array<HTMLInputElement | null>>([]);

  const loadData = React.useCallback(
    async (targetAssessId?: string) => {
      if (!classId || !subjectId) return;
      const params = new URLSearchParams({ classId, subjectId });
      if (targetAssessId) params.set("assessmentId", targetAssessId);

      const res = await fetch(`/api/teacher/scores?${params.toString()}`);
      if (!res.ok) return;
      const data = await res.json();
      setAssessments(data.assessments);
      setStudents(data.students);

      const activeId = targetAssessId || data.assessments[0]?.id || "";
      setAssessmentId(activeId);

      const map: Record<string, string> = {};
      for (const s of data.scores as Array<{ studentId: string; mark: number }>) {
        map[s.studentId] = String(s.mark);
      }
      setMarks(map);
      setNeedsReason(false);
    },
    [classId, subjectId]
  );

  React.useEffect(() => {
    loadData();
  }, [loadData]);

  const currentAssessment = assessments.find((a) => a.id === assessmentId);

  // Live class performance statistics
  const stats = React.useMemo(() => {
    if (!currentAssessment) return null;
    const validMarks: number[] = [];
    for (const s of students) {
      const raw = marks[s.id]?.trim();
      if (!raw) continue;
      const num = Number(raw);
      if (!Number.isNaN(num) && num >= 0 && num <= currentAssessment.maxMark) {
        validMarks.push(num);
      }
    }
    if (validMarks.length === 0) {
      return { count: 0, avg: 0, highest: 0, lowest: 0, belowHalf: 0 };
    }
    const sum = validMarks.reduce((a, b) => a + b, 0);
    const half = currentAssessment.maxMark * 0.5;
    return {
      count: validMarks.length,
      avg: Math.round((sum / validMarks.length) * 10) / 10,
      highest: Math.max(...validMarks),
      lowest: Math.min(...validMarks),
      belowHalf: validMarks.filter((m) => m < half).length,
    };
  }, [currentAssessment, students, marks]);

  async function handleCreateAssessment(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/teacher/scores", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "create_assessment",
        classId,
        subjectId,
        type: newType,
        title: newTitle,
        maxMark: Number(newMaxMark),
        date: new Date().toISOString().slice(0, 10),
        isVisible: newVisible,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      toast(data.error || "Could not create assessment.", "error");
      return;
    }
    setNewOpen(false);
    setNewTitle("");
    toast("Assessment created.", "success");
    await loadData(data.assessment.id);
  }

  async function handleSaveScores() {
    if (!currentAssessment) return;
    const entries: Array<{ studentId: string; mark: number }> = [];

    for (const s of students) {
      const raw = marks[s.id]?.trim();
      if (raw === undefined || raw === "") continue;
      const num = Number(raw);
      if (
        !Number.isInteger(num) ||
        num < 0 ||
        num > currentAssessment.maxMark
      ) {
        toast(
          `Enter a mark between 0 and ${currentAssessment.maxMark} for ${s.firstName} ${s.lastName}.`,
          "error"
        );
        return;
      }
      entries.push({ studentId: s.id, mark: num });
    }

    setSaving(true);
    try {
      const res = await fetch("/api/teacher/scores", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "save_scores",
          assessmentId: currentAssessment.id,
          reason: reason || undefined,
          entries,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.requiresReason) setNeedsReason(true);
        toast(data.error || "Could not save scores.", "error");
        return;
      }
      setSavedLabel("Saved just now");
      toast("Scores saved.", "success");
    } finally {
      setSaving(false);
    }
  }

  async function toggleVisibility() {
    if (!currentAssessment) return;
    const next = !currentAssessment.isVisible;
    const res = await fetch("/api/teacher/scores", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "toggle_visibility",
        assessmentId: currentAssessment.id,
        isVisible: next,
      }),
    });
    if (res.ok) {
      setAssessments((prev) =>
        prev.map((a) =>
          a.id === currentAssessment.id ? { ...a, isVisible: next } : a
        )
      );
      toast(
        next ? "Scores are now visible to parents." : "Assessment hidden while marking.",
        "success"
      );
    }
  }

  async function submitForReview() {
    if (!currentAssessment) return;
    const res = await fetch("/api/teacher/scores", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "submit_review",
        assessmentId: currentAssessment.id,
      }),
    });
    if (res.ok) {
      setAssessments((prev) =>
        prev.map((a) =>
          a.id === currentAssessment.id ? { ...a, submittedForReview: true } : a
        )
      );
      toast("Submitted for class teacher review.", "success");
    }
  }

  async function deleteAssessment() {
    if (!currentAssessment) return;
    const res = await fetch("/api/teacher/scores", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "delete_assessment",
        assessmentId: currentAssessment.id,
      }),
    });
    if (res.ok) {
      setDeleteConfirmOpen(false);
      toast("Assessment deleted.", "success");
      await loadData();
    }
  }

  async function loadSubjectPreview() {
    const res = await fetch("/api/teacher/scores", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "preview_subject",
        classId,
        subjectId,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setPreviewRows(data.preview);
    }
  }

  function exportCsv() {
    if (!currentAssessment) return;
    const lines = [
      "Student Number,Student Name,Mark,Max Mark",
      ...students.map((s) => {
        const val = marks[s.id] ?? "";
        return `"${s.studentNumber}","${s.firstName} ${s.lastName}","${val}","${currentAssessment.maxMark}"`;
      }),
    ];
    const blob = new Blob([lines.join("\n")], {
      type: "text/csv;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${currentAssessment.title.toLowerCase().replace(/\s+/g, "-")}-scores.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <TeacherShell schoolName={schoolName} userName={userName}>
      <PageHeader
        title="Enter scores"
        description="Press Enter to move down. View class stats, toggle visibility, or export CSV."
        action={
          <div className="flex flex-wrap gap-2">
            <Button
              variant="secondary"
              onClick={loadSubjectPreview}
              disabled={!classId || !subjectId}
            >
              Preview subject results
            </Button>
            <Button
              onClick={() => setNewOpen(true)}
              disabled={!classId || !subjectId}
            >
              New assessment
            </Button>
          </div>
        }
      />

      {classes.length === 0 ? (
        <EmptyState message="No classes have been assigned to you yet. Contact your school administrator." />
      ) : (
        <>
          <Card className="mb-6">
            <CardContent className="p-4 grid gap-4 sm:grid-cols-3">
              <FormField id="sc-cls" label="Class">
                <Select
                  id="sc-cls"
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
              <FormField id="sc-sub" label="Subject">
                <Select
                  id="sc-sub"
                  value={subjectId}
                  onChange={(e) => setSubjectId(e.target.value)}
                >
                  {availableSubjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </Select>
              </FormField>
              <FormField
                id="sc-ass"
                label={
                  currentAssessment
                    ? `Assessment (max ${currentAssessment.maxMark})`
                    : "Assessment"
                }
              >
                <Select
                  id="sc-ass"
                  value={assessmentId}
                  onChange={(e) => loadData(e.target.value)}
                >
                  {assessments.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.title} ({a.maxMark})
                    </option>
                  ))}
                </Select>
              </FormField>
            </CardContent>
          </Card>

          {!currentAssessment ? (
            <EmptyState
              message="No assessments yet for this class and subject."
              action={
                <Button onClick={() => setNewOpen(true)}>New assessment</Button>
              }
            />
          ) : students.length === 0 ? (
            <EmptyState message="No students in this class yet." />
          ) : (
            <div className="space-y-4">
              {/* Assessment Controls & Live Stats */}
              <Card>
                <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <CardTitle>{currentAssessment.title}</CardTitle>
                      <Badge
                        variant={
                          currentAssessment.isVisible ? "success" : "warning"
                        }
                      >
                        {currentAssessment.isVisible ? "Visible" : "Hidden"}
                      </Badge>
                      {currentAssessment.submittedForReview ? (
                        <Badge variant="primary">Submitted for review</Badge>
                      ) : null}
                    </div>
                    <CardDescription className="mt-1">
                      {stats
                        ? `Entered: ${stats.count}/${students.length} · Average: ${stats.avg}/${currentAssessment.maxMark} · High: ${stats.highest} · Low: ${stats.lowest} · Below 50%: ${stats.belowHalf}`
                        : ""}
                    </CardDescription>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={toggleVisibility}
                    >
                      {currentAssessment.isVisible ? "Hide" : "Make visible"}
                    </Button>
                    <Button variant="secondary" size="sm" onClick={exportCsv}>
                      Export CSV
                    </Button>
                    {!currentAssessment.submittedForReview ? (
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={submitForReview}
                      >
                        Submit for review
                      </Button>
                    ) : null}
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => setDeleteConfirmOpen(true)}
                    >
                      Delete
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="pt-4" />
              </Card>

              <Card>
                <CardContent className="p-0">
                  <div className="divide-y divide-[var(--border)]">
                    {students.map((stu, idx) => {
                      const val = marks[stu.id] ?? "";
                      const num = Number(val);
                      const invalid =
                        val !== "" &&
                        (Number.isNaN(num) ||
                          num < 0 ||
                          num > currentAssessment.maxMark);

                      return (
                        <div
                          key={stu.id}
                          className="flex items-center justify-between gap-4 px-4 py-3"
                        >
                          <div className="min-w-0">
                            <div className="font-semibold text-[var(--foreground)] truncate">
                              {stu.firstName} {stu.lastName}
                            </div>
                            <div className="text-xs text-[var(--foreground-muted)]">
                              {stu.studentNumber}
                            </div>
                          </div>
                          <div className="w-28 shrink-0">
                            <Input
                              ref={(el) => {
                                inputRefs.current[idx] = el;
                              }}
                              type="number"
                              min={0}
                              max={currentAssessment.maxMark}
                              value={val}
                              error={invalid}
                              className="text-right tabular-nums"
                              onChange={(e) => {
                                setSavedLabel("");
                                setMarks((prev) => ({
                                  ...prev,
                                  [stu.id]: e.target.value,
                                }));
                              }}
                              onKeyDown={(e) => {
                                if (e.key === "Enter") {
                                  e.preventDefault();
                                  inputRefs.current[idx + 1]?.focus();
                                }
                              }}
                            />
                            {invalid ? (
                              <p className="mt-1 text-xs text-[var(--error)]">
                                0 to {currentAssessment.maxMark}
                              </p>
                            ) : null}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>

              {needsReason ? (
                <FormField
                  id="edit-reason"
                  label="Reason for editing after 48-hour window"
                  required
                >
                  <Input
                    id="edit-reason"
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder="Explain why this score is being changed"
                  />
                </FormField>
              ) : null}

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-3">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      const next = { ...marks };
                      for (const s of students) {
                        if (!next[s.id]?.trim()) next[s.id] = "0";
                      }
                      setMarks(next);
                    }}
                  >
                    Fill blanks with 0
                  </Button>
                  <span className="text-sm text-[var(--foreground-muted)]">
                    {savedLabel}
                  </span>
                </div>
                <Button disabled={saving} onClick={handleSaveScores}>
                  {saving ? "Saving..." : "Save scores"}
                </Button>
              </div>
            </div>
          )}
        </>
      )}

      <Dialog
        open={newOpen}
        onClose={() => setNewOpen(false)}
        title="New assessment"
      >
        <form onSubmit={handleCreateAssessment} className="space-y-3">
          <FormField id="na-title" label="Title" required>
            <Input
              id="na-title"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="e.g. Class test 1"
              required
            />
          </FormField>
          <div className="grid gap-3 sm:grid-cols-2">
            <FormField id="na-type" label="Type">
              <Select
                id="na-type"
                value={newType}
                onChange={(e) => setNewType(e.target.value)}
              >
                <option value="class_test">Class test</option>
                <option value="classwork">Classwork</option>
                <option value="homework">Homework</option>
                <option value="quiz">Quiz</option>
                <option value="exam">End-of-term exam</option>
              </Select>
            </FormField>
            <FormField id="na-max" label="Maximum mark" required>
              <Input
                id="na-max"
                type="number"
                min={1}
                max={1000}
                value={newMaxMark}
                onChange={(e) => setNewMaxMark(e.target.value)}
                required
              />
            </FormField>
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={newVisible}
              onChange={(e) => setNewVisible(e.target.checked)}
            />
            Visible to students and parents right away
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setNewOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Create</Button>
          </div>
        </form>
      </Dialog>

      <Dialog
        open={Boolean(previewRows)}
        onClose={() => setPreviewRows(null)}
        title="Subject results preview"
        description="Combined class score + exam score before approval by the school admin."
        className="max-w-2xl"
        footer={
          <Button onClick={() => setPreviewRows(null)}>Close</Button>
        }
      >
        {previewRows ? (
          <ResponsiveTable
            data={previewRows}
            getRowKey={(r) => r.studentId}
            columns={[
              { key: "pos", header: "Pos", numeric: true, render: (r) => r.position },
              { key: "name", header: "Student", render: (r) => r.studentName },
              { key: "cls", header: "Class", numeric: true, render: (r) => r.classScore },
              { key: "exm", header: "Exam", numeric: true, render: (r) => r.examScore },
              { key: "tot", header: "Total", numeric: true, render: (r) => r.totalScore },
              { key: "grd", header: "Grade", render: (r) => r.grade },
            ]}
          />
        ) : null}
      </Dialog>

      <Dialog
        open={deleteConfirmOpen}
        onClose={() => setDeleteConfirmOpen(false)}
        title="Delete assessment?"
        description="This permanently removes the assessment and all entered marks for it."
        footer={
          <>
            <Button
              variant="secondary"
              onClick={() => setDeleteConfirmOpen(false)}
            >
              Cancel
            </Button>
            <Button variant="danger" onClick={deleteAssessment}>
              Delete assessment
            </Button>
          </>
        }
      >
        <p className="text-sm text-[var(--foreground-muted)]">
          {currentAssessment?.title}
        </p>
      </Dialog>
    </TeacherShell>
  );
}
