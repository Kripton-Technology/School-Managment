"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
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
  Select,
  useToast,
} from "@sms/ui";
import { AdminShell } from "@/components/admin-shell";

export default function NewSchoolPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [name, setName] = React.useState("");
  const [shortName, setShortName] = React.useState("");
  const [slogan, setSlogan] = React.useState("");
  const [schoolType, setSchoolType] = React.useState("Basic");
  const [contactPhone, setContactPhone] = React.useState("");
  const [contactEmail, setContactEmail] = React.useState("");
  const [connectionString, setConnectionString] = React.useState("");
  const [saving, setSaving] = React.useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/schools", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          shortName,
          slogan,
          schoolType,
          contactPhone,
          contactEmail,
          connectionString,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast(data.error || "Could not create school.", "error");
        return;
      }
      toast("School created. Continue onboarding.", "success");
      router.push(`/schools/${data.school.id}/onboarding`);
    } finally {
      setSaving(false);
    }
  }

  return (
    <AdminShell userName="Platform Owner">
      <PageHeader
        title="Add school"
        description="Step 1 of 7: Enter school details and connect its Neon database."
      />
      <Card>
        <CardHeader>
          <CardTitle>School details</CardTitle>
          <CardDescription>
            Progress is saved after every step so you can finish later.
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-4">
          <form onSubmit={handleSubmit} className="grid gap-4 sm:grid-cols-2">
            <FormField id="n-name" label="School name" required>
              <Input
                id="n-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </FormField>
            <FormField id="n-short" label="Short name" required>
              <Input
                id="n-short"
                value={shortName}
                onChange={(e) => setShortName(e.target.value)}
                required
              />
            </FormField>
            <FormField id="n-slogan" label="Slogan or motto">
              <Input
                id="n-slogan"
                value={slogan}
                onChange={(e) => setSlogan(e.target.value)}
              />
            </FormField>
            <FormField id="n-type" label="School type">
              <Select
                id="n-type"
                value={schoolType}
                onChange={(e) => setSchoolType(e.target.value)}
              >
                <option value="Basic">Basic</option>
                <option value="JHS">JHS</option>
                <option value="SHS">SHS</option>
                <option value="Combined">Combined</option>
              </Select>
            </FormField>
            <FormField id="n-phone" label="Main phone">
              <Input
                id="n-phone"
                value={contactPhone}
                onChange={(e) => setContactPhone(e.target.value)}
              />
            </FormField>
            <FormField id="n-email" label="Email">
              <Input
                id="n-email"
                type="email"
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
              />
            </FormField>
            <div className="sm:col-span-2">
              <FormField
                id="n-conn"
                label="School Neon pooled connection string"
                hint="Optional during draft; encrypted at rest with AES-256-GCM."
              >
                <Input
                  id="n-conn"
                  type="password"
                  value={connectionString}
                  onChange={(e) => setConnectionString(e.target.value)}
                  placeholder="postgresql://..."
                />
              </FormField>
            </div>
            <div className="sm:col-span-2 flex justify-end pt-2">
              <Button type="submit" disabled={saving}>
                {saving ? "Creating..." : "Create and continue"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </AdminShell>
  );
}
