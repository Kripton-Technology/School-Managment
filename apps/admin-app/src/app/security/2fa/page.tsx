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
  FormField,
  Input,
  PageHeader,
  useToast,
} from "@sms/ui";

export default function TwoFactorSetupPage() {
  const { toast } = useToast();
  const [qrDataUrl, setQrDataUrl] = React.useState<string | null>(null);
  const [manualSecret, setManualSecret] = React.useState<string | null>(null);
  const [code, setCode] = React.useState("");
  const [enabled, setEnabled] = React.useState(false);
  const [loading, setLoading] = React.useState(false);

  async function startSetup() {
    setLoading(true);
    try {
      const res = await fetch("/api/security/2fa", { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        toast(data.error || "Could not start 2FA setup.", "error");
        return;
      }
      setQrDataUrl(data.qrDataUrl);
      setManualSecret(data.manualSecret);
    } finally {
      setLoading(false);
    }
  }

  async function confirmSetup(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch("/api/security/2fa", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast(data.error || "Verification failed.", "error");
        return;
      }
      setEnabled(true);
      toast("Two-factor authentication is now enabled.", "success");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-xl px-4 py-8">
      <PageHeader
        title="Two-factor authentication"
        description="Protect your platform admin account with an authenticator app."
      />

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Authenticator app</CardTitle>
            <Badge variant={enabled ? "success" : "neutral"}>
              {enabled ? "Enabled" : "Setup"}
            </Badge>
          </div>
          <CardDescription>
            Use Google Authenticator, 1Password, or Bitwarden.
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-4 space-y-6">
          {!qrDataUrl ? (
            <Button onClick={startSetup} disabled={loading}>
              {loading ? "Generating..." : "Set up authenticator app"}
            </Button>
          ) : (
            <div className="space-y-4">
              <img
                src={qrDataUrl}
                alt="2FA QR Code"
                className="h-48 w-48 rounded-[var(--radius-sm)] border border-[var(--border)] bg-white p-2"
              />
              {manualSecret ? (
                <p className="text-sm text-[var(--foreground-muted)]">
                  Manual key:{" "}
                  <code className="font-semibold text-[var(--foreground)]">
                    {manualSecret}
                  </code>
                </p>
              ) : null}

              <form onSubmit={confirmSetup} className="space-y-4 max-w-xs">
                <FormField id="totp-verify" label="6-digit code" required>
                  <Input
                    id="totp-verify"
                    inputMode="numeric"
                    maxLength={6}
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    placeholder="000000"
                    required
                  />
                </FormField>
                <Button type="submit" disabled={loading}>
                  {loading ? "Verifying..." : "Verify and enable"}
                </Button>
              </form>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
