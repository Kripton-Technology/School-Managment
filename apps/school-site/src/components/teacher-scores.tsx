"use client";

import * as React from "react";
import {
  Button,
  Card,
  CardContent,
  Dialog,
  EmptyState,
  FormField,
  Input,
  PageHeader,
  Select,
  useToast,
} from "@sms/ui";
import { TeacherShell } from "./teacher-shell";

interface OptionItem {
  id: string;
  name: string;
}

interface AssessmentItem {
  id: string;
  title: string;
  type: string;
  maxMark: number;
  date: string;
  isVisible: boolean;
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
}: {
  schoolName: string;
  userName: string;
  classes: OptionItem[];
  subjects: OptionItem[];
}) {
  const { toast } = useToast();
  const [classId, setClassId] = React.useState(classes[0]?.id || "");
  const [subjectId, setSubjectId] = React.useState(subjects[0]?.id || "");
  const [assessments, setAssessments] = React.useState<AssessmentItem[]>([]);
  const [assessmentId, setAssessmentId] = React.useState("");
  const [students, setStudents] = React.useState<StudentScoreRow[]>([]);
  const [marks, setMarks] = React.useState<Record<string, string>>({});
  const [reason, setReason] = React.useState("");
  const [needsReason, setNeedsReason] = React.useState(false);
  const [savedLabel, setSavedLabel] = React.useState("");
  const [saving, setSaving] = React.useState(false);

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

  return (
    <TeacherShell schoolName={schoolName} userName={userName}>
      <PageHeader
        title="Enter scores"
        description="Press Enter to move to the next student."
        action={
          <Button variant="secondary" onClick={() => setNewOpen(true)}>
            New assessment
          </Button>
        }
      />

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
              {subjects.map((s) => (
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
          action={<Button onClick={() => setNewOpen(true)}>New assessment</Button>}
        />
      ) : students.length === 0 ? (
        <EmptyState message="No students in this class yet." />
      ) : (
        <div className="space-y-4">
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

          <div className="flex items-center justify-between">
            <span className="text-sm text-[var(--foreground-muted)]">
              {savedLabel}
            </span>
            <Button disabled={saving} onClick={handleSaveScores}>
              {saving ? "Saving..." : "Save scores"}
            </Button>
          </div>
        </div>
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
    </TeacherShell>
  );
}
