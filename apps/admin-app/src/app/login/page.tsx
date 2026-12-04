"use client";

import * as React from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { Button, Card, CardContent, FormField, Input } from "@sms/ui";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [totpCode, setTotpCode] = React.useState("");
  const [needsTotp, setNeedsTotp] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await signIn("credentials", {
        email,
        password,
        totpCode: needsTotp ? totpCode : undefined,
        redirect: false,
      });

      if (!res) {
        setError("Unable to sign in right now.");
        return;
      }

      if (res.error) {
        if (res.code === "TOTP_REQUIRED") {
          setNeedsTotp(true);
          setError("Enter the 6-digit code from your authenticator app.");
          return;
        }
        if (res.code === "INVALID_TOTP") {
          setNeedsTotp(true);
          setError("Invalid authenticator code. Try again.");
          return;
        }
        if (res.code === "RATE_LIMITED") {
          setError("Too many login attempts. Please wait 15 minutes.");
          return;
        }
        setError("Incorrect email or password.");
        return;
      }

      router.push("/");
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[var(--background)] flex items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardContent className="p-6 sm:p-8">
          <div className="mb-6 text-center">
            <div className="mx-auto mb-3 h-10 w-10 rounded-[var(--radius-sm)] bg-[var(--primary)] text-[var(--primary-foreground)] flex items-center justify-center text-sm font-semibold">
              PA
            </div>
            <h1 className="text-2xl font-semibold text-[var(--foreground)]">
              Platform Admin
            </h1>
            <p className="mt-1 text-sm text-[var(--foreground-muted)]">
              Sign in with your platform account
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <FormField id="admin-email" label="Email" required>
              <Input
                id="admin-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </FormField>

            <FormField id="admin-password" label="Password" required>
              <Input
                id="admin-password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </FormField>

            {needsTotp ? (
              <FormField
                id="admin-totp"
                label="Authenticator code"
                hint="6-digit code from your authenticator app"
                required
              >
                <Input
                  id="admin-totp"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  autoComplete="one-time-code"
                  value={totpCode}
                  onChange={(e) => setTotpCode(e.target.value)}
                  placeholder="000000"
                  required
                />
              </FormField>
            ) : null}

            {error ? (
              <p className="text-sm text-[var(--error)]" role="alert">
                {error}
              </p>
            ) : null}

            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? "Signing in..." : "Log in"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
