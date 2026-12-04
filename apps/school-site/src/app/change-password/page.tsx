"use client";

import * as React from "react";
import { signOut } from "next-auth/react";
import { Button, Card, CardContent, FormField, Input } from "@sms/ui";

export default function ChangePasswordPage() {
  const [currentSecret, setCurrentSecret] = React.useState("");
  const [newSecret, setNewSecret] = React.useState("");
  const [confirmSecret, setConfirmSecret] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (newSecret !== confirmSecret) {
      setError("New passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentSecret, newSecret }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not update password.");
        return;
      }

      // Session version incremented; sign in again with new credentials
      await signOut({ callbackUrl: "/login" });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[var(--background)] flex items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardContent className="p-6 sm:p-8">
          <h1 className="text-2xl font-semibold text-[var(--foreground)]">
            Change your password
          </h1>
          <p className="mt-1 mb-6 text-sm text-[var(--foreground-muted)]">
            You must set a new password or PIN before continuing.
          </p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <FormField id="current-secret" label="Current password or PIN" required>
              <Input
                id="current-secret"
                type="password"
                value={currentSecret}
                onChange={(e) => setCurrentSecret(e.target.value)}
                required
              />
            </FormField>

            <FormField
              id="new-secret"
              label="New password or PIN"
              hint="At least 6 characters"
              required
            >
              <Input
                id="new-secret"
                type="password"
                value={newSecret}
                onChange={(e) => setNewSecret(e.target.value)}
                required
              />
            </FormField>

            <FormField
              id="confirm-secret"
              label="Confirm new password or PIN"
              required
            >
              <Input
                id="confirm-secret"
                type="password"
                value={confirmSecret}
                onChange={(e) => setConfirmSecret(e.target.value)}
                required
              />
            </FormField>

            {error ? (
              <p className="text-sm text-[var(--error)]" role="alert">
                {error}
              </p>
            ) : null}

            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? "Saving..." : "Save and sign in again"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
