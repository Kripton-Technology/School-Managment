"use client";

import * as React from "react";
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  EmptyState,
  FormField,
  Input,
  PageHeader,
  Select,
  useToast,
} from "@sms/ui";
import { SchoolAdminShell } from "./school-admin-shell";

interface AnnouncementItem {
  id: string;
  title: string;
  body: string;
  audience: string;
  createdAt: string;
}

export function AnnouncementsManager({
  schoolName,
  userName,
  initialAnnouncements,
}: {
  schoolName: string;
  userName: string;
  initialAnnouncements: AnnouncementItem[];
}) {
  const { toast } = useToast();
  const [items, setItems] = React.useState(initialAnnouncements);
  const [title, setTitle] = React.useState("");
  const [body, setBody] = React.useState("");
  const [audience, setAudience] = React.useState("all");
  const [sendSms, setSendSms] = React.useState(false);
  const [sendEmail, setSendEmail] = React.useState(false);
  const [saving, setSaving] = React.useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/admin/announcements", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, body, audience, sendSms, sendEmail }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast(data.error || "Could not post announcement.", "error");
        return;
      }
      setItems((prev) => [
        {
          id: data.announcement.id,
          title: data.announcement.title,
          body: data.announcement.body,
          audience: data.announcement.audience,
          createdAt: new Date().toLocaleDateString(),
        },
        ...prev,
      ]);
      setTitle("");
      setBody("");
      toast("Announcement posted.", "success");
    } finally {
      setSaving(false);
    }
  }

  return (
    <SchoolAdminShell schoolName={schoolName} userName={userName}>
      <PageHeader
        title="Announcements"
        description="Send notices to the whole school, parents, or teachers."
      />

      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Post announcement</CardTitle>
          </CardHeader>
          <CardContent className="pt-4">
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <FormField id="ann-title" label="Title" required>
                  <Input
                    id="ann-title"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    required
                  />
                </FormField>
                <FormField id="ann-aud" label="Audience">
                  <Select
                    id="ann-aud"
                    value={audience}
                    onChange={(e) => setAudience(e.target.value)}
                  >
                    <option value="all">Everyone</option>
                    <option value="parents">Parents only</option>
                    <option value="teachers">Teachers only</option>
                  </Select>
                </FormField>
              </div>
              <FormField id="ann-body" label="Message" required>
                <textarea
                  id="ann-body"
                  rows={3}
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  className="w-full rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--surface)] p-3 text-base"
                  required
                />
              </FormField>
              <div className="flex flex-wrap gap-6">
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={sendSms}
                    onChange={(e) => setSendSms(e.target.checked)}
                  />
                  Also send SMS (batched)
                </label>
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={sendEmail}
                    onChange={(e) => setSendEmail(e.target.checked)}
                  />
                  Also send email (batched)
                </label>
              </div>
              <Button type="submit" disabled={saving}>
                {saving ? "Posting..." : "Post announcement"}
              </Button>
            </form>
          </CardContent>
        </Card>

        {items.length === 0 ? (
          <EmptyState message="No announcements posted yet." />
        ) : (
          <div className="space-y-3">
            {items.map((item) => (
              <Card key={item.id}>
                <CardContent className="p-4 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold">{item.title}</span>
                    <span className="text-xs text-[var(--foreground-muted)]">
                      {item.audience} · {item.createdAt}
                    </span>
                  </div>
                  <p className="text-sm text-[var(--foreground-muted)]">
                    {item.body}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </SchoolAdminShell>
  );
}
