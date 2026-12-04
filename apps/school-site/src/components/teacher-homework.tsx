"use client";

import * as React from "react";
import {
  Button,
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

interface HomeworkRow {
  id: string;
  title: string;
  classId: string;
  subjectId: string;
  dueDate: string;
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
  const [open, setOpen] = React.useState(false);
  const [classId, setClassId] = React.useState(classes[0]?.id || "");
  const [subjectId, setSubjectId] = React.useState(subjects[0]?.id || "");
  const [title, setTitle] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [dueDate, setDueDate] = React.useState(
    new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10)
  );

  const classMap = new Map(classes.map((c) => [c.id, c.name]));
  const subjectMap = new Map(subjects.map((s) => [s.id, s.name]));

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/teacher/homework", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ classId, subjectId, title, description, dueDate }),
    });
    const data = await res.json();
    if (!res.ok) {
      toast(data.error || "Could not post homework.", "error");
      return;
    }
    setOpen(false);
    setTitle("");
    setDescription("");
    setAssignments((prev) => [data.assignment, ...prev]);
    toast("Homework posted.", "success");
  }

  return (
    <TeacherShell schoolName={schoolName} userName={userName}>
      <PageHeader
        title="Homework"
        description="Post assignments with due dates for students and parents."
        action={<Button onClick={() => setOpen(true)}>Post homework</Button>}
      />

      <ResponsiveTable
        data={assignments}
        getRowKey={(a) => a.id}
        emptyState={
          <EmptyState
            message="No homework posted yet."
            action={<Button onClick={() => setOpen(true)}>Post homework</Button>}
          />
        }
        columns={[
          { key: "title", header: "Assignment", render: (a) => a.title },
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
        ]}
      />

      <Dialog open={open} onClose={() => setOpen(false)} title="Post homework">
        <form onSubmit={handleCreate} className="space-y-3">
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
          <FormField id="hw-due" label="Due date" required>
            <Input
              id="hw-due"
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              required
            />
          </FormField>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Post</Button>
          </div>
        </form>
      </Dialog>
    </TeacherShell>
  );
}
