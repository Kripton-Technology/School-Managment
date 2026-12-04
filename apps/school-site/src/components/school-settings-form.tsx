"use client";

import * as React from "react";
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  FormField,
  Input,
  PageHeader,
  useToast,
} from "@sms/ui";
import { SchoolAdminShell } from "./school-admin-shell";

export function SchoolSettingsForm({
  schoolName,
  userName,
  initial,
}: {
  schoolName: string;
  userName: string;
  initial: {
    classScoreWeight: number;
    examScoreWeight: number;
    showClassTests: boolean;
    showClassAverage: boolean;
    showPositionTrend: boolean;
    scoreEditWindowHours: number;
  };
}) {
  const { toast } = useToast();
  const [classScoreWeight, setClassScoreWeight] = React.useState(
    String(initial.classScoreWeight)
  );
  const [examScoreWeight, setExamScoreWeight] = React.useState(
    String(initial.examScoreWeight)
  );
  const [showClassTests, setShowClassTests] = React.useState(
    initial.showClassTests
  );
  const [showClassAverage, setShowClassAverage] = React.useState(
    initial.showClassAverage
  );
  const [showPositionTrend, setShowPositionTrend] = React.useState(
    initial.showPositionTrend
  );
  const [scoreEditWindowHours, setScoreEditWindowHours] = React.useState(
    String(initial.scoreEditWindowHours)
  );
  const [saving, setSaving] = React.useState(false);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          classScoreWeight: Number(classScoreWeight),
          examScoreWeight: Number(examScoreWeight),
          showClassTests,
          showClassAverage,
          showPositionTrend,
          scoreEditWindowHours: Number(scoreEditWindowHours),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast(data.error || "Could not save settings.", "error");
        return;
      }
      toast("Settings saved.", "success");
    } finally {
      setSaving(false);
    }
  }

  return (
    <SchoolAdminShell schoolName={schoolName} userName={userName}>
      <PageHeader
        title="Assessment and visibility rules"
        description="Control score weights, edit window, and what parents see during the term."
      />
      <Card>
        <CardHeader>
          <CardTitle>Settings</CardTitle>
          <CardDescription>
            Official end-of-term report cards always remain locked until published and paid.
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-4">
          <form onSubmit={handleSave} className="space-y-4 max-w-lg">
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField id="w-cls" label="Class score weight (%)">
                <Input
                  id="w-cls"
                  type="number"
                  value={classScoreWeight}
                  onChange={(e) => {
                    setClassScoreWeight(e.target.value);
                    const n = Number(e.target.value);
                    if (!Number.isNaN(n) && n >= 0 && n <= 100) {
                      setExamScoreWeight(String(100 - n));
                    }
                  }}
                />
              </FormField>
              <FormField id="w-exm" label="Exam score weight (%)">
                <Input
                  id="w-exm"
                  type="number"
                  value={examScoreWeight}
                  onChange={(e) => setExamScoreWeight(e.target.value)}
                />
              </FormField>
            </div>

            <FormField id="w-edit" label="Teacher score edit window (hours)">
              <Input
                id="w-edit"
                type="number"
                min={1}
                max={720}
                value={scoreEditWindowHours}
                onChange={(e) => setScoreEditWindowHours(e.target.value)}
              />
            </FormField>

            <div className="space-y-2 pt-2">
              <label className="flex items-center gap-2 text-base">
                <input
                  type="checkbox"
                  checked={showClassTests}
                  onChange={(e) => setShowClassTests(e.target.checked)}
                />
                Show class test scores to students and parents during the term
              </label>
              <label className="flex items-center gap-2 text-base">
                <input
                  type="checkbox"
                  checked={showClassAverage}
                  onChange={(e) => setShowClassAverage(e.target.checked)}
                />
                Show class average on report cards
              </label>
              <label className="flex items-center gap-2 text-base">
                <input
                  type="checkbox"
                  checked={showPositionTrend}
                  onChange={(e) => setShowPositionTrend(e.target.checked)}
                />
                Show position in class
              </label>
            </div>

            <Button type="submit" disabled={saving}>
              {saving ? "Saving..." : "Save settings"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </SchoolAdminShell>
  );
}
