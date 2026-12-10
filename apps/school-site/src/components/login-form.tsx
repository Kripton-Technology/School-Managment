"use client";

import * as React from "react";
import Link from "next/link";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Button, Card, CardContent, FormField, Input } from "@sms/ui";

export function LoginForm({
  schoolName,
  shortName,
  slogan,
  logoUrl,
}: {
  schoolName: string;
  shortName: string;
  slogan: string | null;
  logoUrl: string | null;
}) {
  const router = useRouter();
  const [identifier, setIdentifier] = React.useState("");
  const [secret, setSecret] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await signIn("credentials", {
        identifier,
        secret,
        redirect: false,
      });

      if (!res) {
        setError("Unable to sign in right now.");
        return;
      }

      if (res.error) {
        if (res.code === "RATE_LIMITED") {
          setError("Too many login attempts. Please wait 15 minutes.");
          return;
        }
        setError("Incorrect ID, email, phone, or password.");
        return;
      }

      router.push("/portal");
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[var(--background)] flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md space-y-3">
        <div>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--primary)] hover:underline"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to main site
          </Link>
        </div>
        <Card className="w-full border-t-4 border-t-[var(--primary)] shadow-md">
          <CardContent className="p-6 sm:p-8">
            <div className="mb-6 text-center">
              {logoUrl ? (
                <img
                  src={logoUrl}
                  alt={schoolName}
                  className="mx-auto mb-3 h-12 w-12 rounded-md object-contain"
                />
              ) : (
                <div className="mx-auto mb-3 h-10 w-10 rounded-md bg-[var(--primary)] text-[var(--accent)] flex items-center justify-center text-sm font-bold">
                  {shortName.slice(0, 2).toUpperCase()}
                </div>
              )}
              <h1 className="text-2xl font-bold text-[var(--foreground)]">
                {schoolName}
              </h1>
              {slogan ? (
                <p className="mt-1 text-sm text-[var(--foreground-muted)]">
                  {slogan}
                </p>
              ) : null}
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <FormField
                id="login-identifier"
                label="Student ID, email, or phone"
                required
              >
                <Input
                  id="login-identifier"
                  type="text"
                  autoComplete="username"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  required
                />
              </FormField>

              <FormField id="login-secret" label="PIN or password" required>
                <Input
                  id="login-secret"
                  type="password"
                  autoComplete="current-password"
                  value={secret}
                  onChange={(e) => setSecret(e.target.value)}
                  required
                />
              </FormField>

              {error ? (
                <p className="text-sm text-[var(--error)]" role="alert">
                  {error}
                </p>
              ) : null}

              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? "Signing in..." : "Log in"}
              </Button>
            </form>

            <div className="mt-4 text-center text-xs text-[var(--foreground-muted)] space-y-2">
              <p>
                <Link
                  href="/forgot-password"
                  className="text-sm font-semibold text-[var(--primary)] hover:underline"
                >
                  Forgot password or PIN? Reset here
                </Link>
              </p>
              <p>
                Students: use your Student ID and PIN. Parents: use your phone
                number and password.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
