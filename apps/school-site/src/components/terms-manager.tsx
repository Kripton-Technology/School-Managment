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
import { SchoolAdminShell } from "./school-admin-shell";

interface YearRow {
  id: string;
  name: string;
  isCurrent: boolean;
  startDate: string | null;
  endDate: string | null;
}

interface TermRow {
  id: string;
  academicYearId: string;
  name: string;
  termNumber: number;
  isCurrent: boolean;
  startDate: string | null;
  endDate: string | null;
  reopeningDate: string | null;
  accessOpen: boolean;
}

export function TermsManager({
  schoolName,
  userName,
  collectionMode,
  initialYears,
  initialTerms,
}: {
  schoolName: string;
  userName: string;
  collectionMode: string;
  initialYears: YearRow[];
  initialTerms: TermRow[];
}) {
  const { toast } = useToast();
  const [years, setYears] = React.useState(initialYears);
  const [terms, setTerms] = React.useState(initialTerms);

  const [yearOpen, setYearOpen] = React.useState(false);
  const [yearName, setYearName] = React.useState("2026/2027");
  const [yearStart, setYearStart] = React.useState("");
  const [yearEnd, setYearEnd] = React.useState("");

  const [termOpen, setTermOpen] = React.useState(false);
  const [termYearId, setTermYearId] = React.useState(initialYears[0]?.id || "");
  const [termName, setTermName] = React.useState("Term 1");
  const [termNumber, setTermNumber] = React.useState("1");
  const [termStart, setTermStart] = React.useState("");
  const [termEnd, setTermEnd] = React.useState("");
  const [termReopen, setTermReopen] = React.useState("");
  const [termCurrent, setTermCurrent] = React.useState(true);
  const [saving, setSaving] = React.useState(false);

  const yearMap = new Map(years.map((y) => [y.id, y.name]));

  async function refresh() {
    const res = await fetch("/api/admin/terms");
    if (res.ok) {
      const data = await res.json();
      setYears(data.academicYears || []);
      setTerms(data.terms || []);
      if (!termYearId && data.academicYears?.[0]?.id) {
        setTermYearId(data.academicYears[0].id);
      }
    }
  }

  async function handleCreateYear(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/admin/terms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "create_year",
          name: yearName,
          startDate: yearStart,
          endDate: yearEnd,
          isCurrent: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast(data.error || "Could not create academic year.", "error");
        return;
      }
      setYearOpen(false);
      setTermYearId(data.year.id);
      toast("Academic year added.", "success");
      await refresh();
    } finally {
      setSaving(false);
    }
  }

  async function handleCreateTerm(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/admin/terms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "create_term",
          academicYearId: termYearId,
          name: termName,
          termNumber: Number(termNumber) || 1,
          startDate: termStart,
          endDate: termEnd,
          reopeningDate: termReopen,
          isCurrent: termCurrent,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast(data.error || "Could not add term.", "error");
        return;
      }
      setTermOpen(false);
      toast("Term added.", "success");
      await refresh();
    } finally {
      setSaving(false);
    }
  }

  async function handleSetActive(termId: string) {
    const res = await fetch("/api/admin/terms", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "set_current_term", termId }),
    });
    if (res.ok) {
      toast("Active term updated.", "success");
      await refresh();
    }
  }

  async function handleToggleAccess(term: TermRow) {
    const res = await fetch("/api/admin/terms", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "toggle_term_access",
        termId: term.id,
        accessOpen: !term.accessOpen,
      }),
    });
    if (res.ok) {
      toast(
        !term.accessOpen
          ? `Term results opened for ${term.name}.`
          : `Term results closed for ${term.name}.`,
        "success"
      );
      await refresh();
    }
  }

  async function handleDeleteTerm(termId: string) {
    const res = await fetch(`/api/admin/terms?id=${encodeURIComponent(termId)}`, {
      method: "DELETE",
    });
    const data = await res.json();
    if (!res.ok) {
      toast(data.error || "Could not delete term.", "error");
      return;
    }
    toast("Term removed.", "success");
    await refresh();
  }

  return (
    <SchoolAdminShell schoolName={schoolName} userName={userName}>
      <PageHeader
        title="Academic years and terms"
        description="Create academic years, add terms, and choose which term is currently active."
        action={
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" onClick={() => setYearOpen(true)}>
              Add academic year
            </Button>
            <Button
              onClick={() => setTermOpen(true)}
              disabled={years.length === 0}
            >
              Add term
            </Button>
          </div>
        }
      />

      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Academic years</CardTitle>
            <CardDescription>
              Create an academic year first, then add Term 1, Term 2, and Term 3 under it.
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-3 flex flex-wrap gap-2">
            {years.length === 0 ? (
              <p className="text-sm text-[var(--foreground-muted)]">
                No academic years yet. Click &ldquo;Add academic year&rdquo; to begin.
              </p>
            ) : (
              years.map((y) => (
                <div
                  key={y.id}
                  className="inline-flex items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-sm font-semibold"
                >
                  <span>{y.name}</span>
                  {y.isCurrent ? <Badge variant="success">Current</Badge> : null}
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <ResponsiveTable
          data={terms}
          getRowKey={(t) => t.id}
          emptyState={
            <EmptyState
              message="No terms added yet."
              action={
                years.length > 0 ? (
                  <Button onClick={() => setTermOpen(true)}>Add term</Button>
                ) : (
                  <Button onClick={() => setYearOpen(true)}>
                    Add academic year
                  </Button>
                )
              }
            />
          }
          columns={[
            {
              key: "name",
              header: "Term",
              render: (t) => (
                <div>
                  <div className="font-semibold">{t.name}</div>
                  <div className="text-xs text-[var(--foreground-muted)]">
                    {yearMap.get(t.academicYearId) || "Academic year"}
                  </div>
                </div>
              ),
            },
            {
              key: "dates",
              header: "Dates",
              render: (t) =>
                t.startDate || t.endDate
                  ? `${t.startDate || "?"} → ${t.endDate || "?"}`
                  : "Not set",
            },
            {
              key: "status",
              header: "Status",
              render: (t) => (
                <div className="flex flex-wrap gap-1.5">
                  <Badge variant={t.isCurrent ? "success" : "neutral"}>
                    {t.isCurrent ? "Active term" : "Inactive"}
                  </Badge>
                  {collectionMode === "school" ? (
                    <Badge variant={t.accessOpen ? "primary" : "warning"}>
                      {t.accessOpen ? "Results open" : "Awaiting settlement"}
                    </Badge>
                  ) : null}
                </div>
              ),
            },
            {
              key: "actions",
              header: "Actions",
              numeric: true,
              render: (t) => (
                <div className="flex flex-wrap justify-end gap-2">
                  {!t.isCurrent ? (
                    <Button size="sm" onClick={() => handleSetActive(t.id)}>
                      Set active
                    </Button>
                  ) : null}
                  {collectionMode === "school" ? (
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => handleToggleAccess(t)}
                    >
                      {t.accessOpen ? "Close results" : "Open results"}
                    </Button>
                  ) : null}
                  {!t.isCurrent ? (
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => handleDeleteTerm(t.id)}
                    >
                      Delete
                    </Button>
                  ) : null}
                </div>
              ),
            },
          ]}
        />
      </div>

      {/* Add Academic Year Dialog */}
      <Dialog
        open={yearOpen}
        onClose={() => setYearOpen(false)}
        title="Add academic year"
      >
        <form onSubmit={handleCreateYear} className="space-y-3">
          <FormField id="yr-name" label="Academic year name" required>
            <Input
              id="yr-name"
              value={yearName}
              onChange={(e) => setYearName(e.target.value)}
              placeholder="2026/2027"
              required
            />
          </FormField>
          <div className="grid gap-3 sm:grid-cols-2">
            <FormField id="yr-start" label="Start date (optional)">
              <Input
                id="yr-start"
                type="date"
                value={yearStart}
                onChange={(e) => setYearStart(e.target.value)}
              />
            </FormField>
            <FormField id="yr-end" label="End date (optional)">
              <Input
                id="yr-end"
                type="date"
                value={yearEnd}
                onChange={(e) => setYearEnd(e.target.value)}
              />
            </FormField>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setYearOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Saving..." : "Save year"}
            </Button>
          </div>
        </form>
      </Dialog>

      {/* Add Term Dialog */}
      <Dialog
        open={termOpen}
        onClose={() => setTermOpen(false)}
        title="Add term"
      >
        <form onSubmit={handleCreateTerm} className="space-y-3">
          <FormField id="tm-year" label="Academic year" required>
            <Select
              id="tm-year"
              value={termYearId}
              onChange={(e) => setTermYearId(e.target.value)}
              required
            >
              {years.map((y) => (
                <option key={y.id} value={y.id}>
                  {y.name}
                </option>
              ))}
            </Select>
          </FormField>
          <div className="grid gap-3 sm:grid-cols-2">
            <FormField id="tm-name" label="Term name" required>
              <Input
                id="tm-name"
                value={termName}
                onChange={(e) => setTermName(e.target.value)}
                placeholder="Term 1"
                required
              />
            </FormField>
            <FormField id="tm-num" label="Term number" required>
              <Select
                id="tm-num"
                value={termNumber}
                onChange={(e) => setTermNumber(e.target.value)}
              >
                <option value="1">1 (First term)</option>
                <option value="2">2 (Second term)</option>
                <option value="3">3 (Third term)</option>
                <option value="4">4 (Other)</option>
              </Select>
            </FormField>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <FormField id="tm-start" label="Start date">
              <Input
                id="tm-start"
                type="date"
                value={termStart}
                onChange={(e) => setTermStart(e.target.value)}
              />
            </FormField>
            <FormField id="tm-end" label="End date">
              <Input
                id="tm-end"
                type="date"
                value={termEnd}
                onChange={(e) => setTermEnd(e.target.value)}
              />
            </FormField>
          </div>
          <FormField id="tm-reopen" label="Next reopening date (optional)">
            <Input
              id="tm-reopen"
              type="date"
              value={termReopen}
              onChange={(e) => setTermReopen(e.target.value)}
            />
          </FormField>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={termCurrent}
              onChange={(e) => setTermCurrent(e.target.checked)}
            />
            Set as active term immediately
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setTermOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Saving..." : "Save term"}
            </Button>
          </div>
        </form>
      </Dialog>
    </SchoolAdminShell>
  );
}
