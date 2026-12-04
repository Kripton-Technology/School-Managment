"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  Badge,
  Button,
  Dialog,
  FormField,
  Input,
  PageHeader,
  ResponsiveTable,
  Select,
  useToast,
} from "@sms/ui";

interface TeamMember {
  id: string;
  name: string;
  email: string;
  role: string;
  totpEnabled: boolean;
  isActive: boolean;
}

export function TeamManagerClient({
  initialMembers,
}: {
  initialMembers: TeamMember[];
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [open, setOpen] = React.useState(false);
  const [name, setName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [role, setRole] = React.useState("support");
  const [temporaryPassword, setTemporaryPassword] = React.useState("");
  const [busy, setBusy] = React.useState(false);

  async function handleInvite(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await fetch("/api/team", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, role, temporaryPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast(data.error || "Could not add member.", "error");
        return;
      }
      setOpen(false);
      setName("");
      setEmail("");
      setTemporaryPassword("");
      toast("Team member added.", "success");
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function toggleMember(userId: string, isActive: boolean) {
    const res = await fetch("/api/team", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId, isActive }),
    });
    if (res.ok) {
      toast(isActive ? "Account activated." : "Account deactivated.", "success");
      router.refresh();
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Platform team"
        description="Manage Owner, Finance, and Support accounts."
        action={<Button onClick={() => setOpen(true)}>Add team member</Button>}
      />

      <ResponsiveTable
        data={initialMembers}
        getRowKey={(m) => m.id}
        columns={[
          { key: "name", header: "Name", render: (m) => m.name },
          { key: "email", header: "Email", render: (m) => m.email },
          { key: "role", header: "Role", render: (m) => m.role },
          {
            key: "2fa",
            header: "2FA",
            render: (m) => (
              <Badge variant={m.totpEnabled ? "success" : "warning"}>
                {m.totpEnabled ? "Enabled" : "Not set"}
              </Badge>
            ),
          },
          {
            key: "status",
            header: "Status",
            render: (m) => (
              <Badge variant={m.isActive ? "success" : "neutral"}>
                {m.isActive ? "Active" : "Inactive"}
              </Badge>
            ),
          },
          {
            key: "actions",
            header: "Action",
            numeric: true,
            render: (m) => (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => toggleMember(m.id, !m.isActive)}
              >
                {m.isActive ? "Deactivate" : "Activate"}
              </Button>
            ),
          },
        ]}
      />

      <Dialog open={open} onClose={() => setOpen(false)} title="Add team member">
        <form onSubmit={handleInvite} className="space-y-3">
          <FormField id="tm-name" label="Full name" required>
            <Input
              id="tm-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </FormField>
          <FormField id="tm-email" label="Email" required>
            <Input
              id="tm-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </FormField>
          <FormField id="tm-role" label="Role">
            <Select
              id="tm-role"
              value={role}
              onChange={(e) => setRole(e.target.value)}
            >
              <option value="support">Support</option>
              <option value="finance">Finance</option>
              <option value="owner">Owner</option>
            </Select>
          </FormField>
          <FormField
            id="tm-pass"
            label="Temporary password"
            hint="Minimum 10 characters"
            required
          >
            <Input
              id="tm-pass"
              type="password"
              value={temporaryPassword}
              onChange={(e) => setTemporaryPassword(e.target.value)}
              required
            />
          </FormField>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={busy}>
              Save
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
