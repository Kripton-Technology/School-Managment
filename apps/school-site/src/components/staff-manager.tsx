"use client";

import * as React from "react";
import {
  Badge,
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
import { SchoolAdminShell } from "./school-admin-shell";

interface StaffRow {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  role: string;
  isActive: boolean;
}

export function StaffManager({
  schoolName,
  userName,
  initialStaff,
}: {
  schoolName: string;
  userName: string;
  initialStaff: StaffRow[];
}) {
  const { toast } = useToast();
  const [staff, setStaff] = React.useState(initialStaff);
  const [open, setOpen] = React.useState(false);
  const [step, setStep] = React.useState<1 | 2>(1);

  const [name, setName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [role, setRole] = React.useState("teacher");
  const [temporaryPassword, setTemporaryPassword] = React.useState("");
  const [saving, setSaving] = React.useState(false);

  async function refresh() {
    const res = await fetch("/api/admin/staff");
    if (res.ok) {
      const data = await res.json();
      setStaff(data.staff);
    }
  }

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/admin/staff", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          phone,
          role,
          temporaryPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast(data.error || "Could not add staff member.", "error");
        return;
      }
      setOpen(false);
      setName("");
      setEmail("");
      setPhone("");
      setTemporaryPassword("");
      toast("Staff account created.", "success");
      await refresh();
    } finally {
      setSaving(false);
    }
  }

  async function toggleActive(userId: string, isActive: boolean) {
    const res = await fetch("/api/admin/staff", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId, isActive }),
    });
    if (res.ok) {
      toast(isActive ? "Account activated." : "Account deactivated.", "success");
      await refresh();
    }
  }

  return (
    <SchoolAdminShell schoolName={schoolName} userName={userName}>
      <PageHeader
        title="Staff and teachers"
        description="Add teachers, class teachers, head teachers, and bursars."
        action={<Button onClick={() => setOpen(true)}>Add staff</Button>}
      />

      <ResponsiveTable
        data={staff}
        getRowKey={(s) => s.id}
        emptyState={
          <EmptyState
            message="No staff members added yet."
            action={<Button onClick={() => setOpen(true)}>Add staff</Button>}
          />
        }
        columns={[
          { key: "name", header: "Name", render: (s) => s.name },
          {
            key: "role",
            header: "Role",
            render: (s) => s.role.replace("_", " "),
          },
          {
            key: "contact",
            header: "Contact",
            render: (s) => s.phone || s.email || "-",
          },
          {
            key: "status",
            header: "Status",
            render: (s) => (
              <Badge variant={s.isActive ? "success" : "neutral"}>
                {s.isActive ? "Active" : "Inactive"}
              </Badge>
            ),
          },
          {
            key: "actions",
            header: "Actions",
            numeric: true,
            render: (s) => (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => toggleActive(s.id, !s.isActive)}
              >
                {s.isActive ? "Deactivate" : "Activate"}
              </Button>
            ),
          },
        ]}
      />

      <Dialog
        open={open}
        onClose={() => {
          setOpen(false);
          setStep(1);
        }}
        title={`Add staff (Step ${step} of 2)`}
      >
        <form onSubmit={handleAdd} className="space-y-3">
          {step === 1 ? (
            <>
              <FormField id="sf-name" label="Full name" required>
                <Input
                  id="sf-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </FormField>
              <FormField id="sf-role" label="Role" required>
                <Select
                  id="sf-role"
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                >
                  <option value="teacher">Teacher</option>
                  <option value="class_teacher">Class Teacher</option>
                  <option value="head_teacher">Head Teacher</option>
                  <option value="accountant">Accountant / Bursar</option>
                  <option value="school_admin">School Admin</option>
                </Select>
              </FormField>
              <div className="flex justify-end gap-2 pt-2">
                <Button variant="secondary" onClick={() => setOpen(false)}>
                  Cancel
                </Button>
                <Button
                  type="button"
                  onClick={() => {
                    if (!name.trim()) {
                      toast("Enter full name first.", "error");
                      return;
                    }
                    setStep(2);
                  }}
                >
                  Next
                </Button>
              </div>
            </>
          ) : (
            <>
              <FormField id="sf-phone" label="Phone (Ghana)" required>
                <Input
                  id="sf-phone"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="0241234567"
                  required
                />
              </FormField>
              <FormField id="sf-email" label="Email">
                <Input
                  id="sf-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </FormField>
              <FormField id="sf-pass" label="Temporary password" required>
                <Input
                  id="sf-pass"
                  type="password"
                  value={temporaryPassword}
                  onChange={(e) => setTemporaryPassword(e.target.value)}
                  required
                />
              </FormField>
              <div className="flex justify-between gap-2 pt-2">
                <Button variant="secondary" onClick={() => setStep(1)}>
                  Back
                </Button>
                <Button type="submit" disabled={saving}>
                  {saving ? "Saving..." : "Save staff"}
                </Button>
              </div>
            </>
          )}
        </form>
      </Dialog>
    </SchoolAdminShell>
  );
}
