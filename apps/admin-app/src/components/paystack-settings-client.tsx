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
  Select,
  useToast,
} from "@sms/ui";

export function PaystackSettingsClient({
  initial,
}: {
  initial: {
    mode: "test" | "live";
    testPublicKey: string;
    testSecretKeyMasked: string | null;
    livePublicKey: string;
    liveSecretKeyMasked: string | null;
  };
}) {
  const { toast } = useToast();
  const [mode, setMode] = React.useState<"test" | "live">(initial.mode);
  const [testPublicKey, setTestPublicKey] = React.useState(
    initial.testPublicKey
  );
  const [testSecretKey, setTestSecretKey] = React.useState("");
  const [testMask, setTestMask] = React.useState(initial.testSecretKeyMasked);

  const [livePublicKey, setLivePublicKey] = React.useState(
    initial.livePublicKey
  );
  const [liveSecretKey, setLiveSecretKey] = React.useState("");
  const [liveMask, setLiveMask] = React.useState(initial.liveSecretKeyMasked);

  const [saving, setSaving] = React.useState(false);
  const [testing, setTesting] = React.useState(false);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/settings/paystack", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode,
          testPublicKey,
          testSecretKey,
          livePublicKey,
          liveSecretKey,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast(data.error || "Could not save Paystack settings.", "error");
        return;
      }
      setTestMask(data.testSecretKeyMasked);
      setLiveMask(data.liveSecretKeyMasked);
      setTestSecretKey("");
      setLiveSecretKey("");
      toast(`Paystack settings saved (${mode.toUpperCase()} mode).`, "success");
    } finally {
      setSaving(false);
    }
  }

  async function handleTestConnection() {
    setTesting(true);
    try {
      const res = await fetch("/api/settings/paystack", { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        toast(data.error || "Connection test failed.", "error");
        return;
      }
      toast(data.message || "Paystack connected.", "success");
    } finally {
      setTesting(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Paystack settings"
        description="Switch between Test and Live mode without changing code. Secret keys are encrypted at rest."
        action={
          <Badge variant={mode === "live" ? "success" : "warning"}>
            {mode === "live" ? "Live mode" : "Test mode"}
          </Badge>
        }
      />

      <form onSubmit={handleSave} className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Active mode</CardTitle>
            <CardDescription>
              Choose which Paystack keys are active for all student payments and
              webhooks.
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-4">
            <FormField id="ps-mode" label="Environment mode">
              <Select
                id="ps-mode"
                value={mode}
                onChange={(e) => setMode(e.target.value as "test" | "live")}
                className="max-w-xs"
              >
                <option value="test">Test mode (sandbox)</option>
                <option value="live">Live mode (real payments)</option>
              </Select>
            </FormField>
          </CardContent>
        </Card>

        <div className="grid gap-6 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Test keys</CardTitle>
              <CardDescription>
                Used when Environment mode is set to Test.
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-4 space-y-4">
              <FormField id="ps-tpub" label="Test public key">
                <Input
                  id="ps-tpub"
                  value={testPublicKey}
                  onChange={(e) => setTestPublicKey(e.target.value)}
                  placeholder="pk_test_..."
                />
              </FormField>
              <FormField
                id="ps-tsec"
                label="Test secret key"
                hint={
                  testMask
                    ? `Saved: ${testMask} (leave blank to keep existing)`
                    : "Encrypted with AES-256-GCM before saving"
                }
              >
                <Input
                  id="ps-tsec"
                  type="password"
                  value={testSecretKey}
                  onChange={(e) => setTestSecretKey(e.target.value)}
                  placeholder="sk_test_..."
                />
              </FormField>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Live keys</CardTitle>
              <CardDescription>
                Used when Environment mode is set to Live.
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-4 space-y-4">
              <FormField id="ps-lpub" label="Live public key">
                <Input
                  id="ps-lpub"
                  value={livePublicKey}
                  onChange={(e) => setLivePublicKey(e.target.value)}
                  placeholder="pk_live_..."
                />
              </FormField>
              <FormField
                id="ps-lsec"
                label="Live secret key"
                hint={
                  liveMask
                    ? `Saved: ${liveMask} (leave blank to keep existing)`
                    : "Encrypted with AES-256-GCM before saving"
                }
              >
                <Input
                  id="ps-lsec"
                  type="password"
                  value={liveSecretKey}
                  onChange={(e) => setLiveSecretKey(e.target.value)}
                  placeholder="sk_live_..."
                />
              </FormField>
            </CardContent>
          </Card>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-3">
          <Button
            type="button"
            variant="secondary"
            disabled={testing}
            onClick={handleTestConnection}
          >
            {testing ? "Testing..." : "Test connection"}
          </Button>
          <Button type="submit" disabled={saving}>
            {saving ? "Saving..." : "Save settings"}
          </Button>
        </div>
      </form>
    </div>
  );
}
