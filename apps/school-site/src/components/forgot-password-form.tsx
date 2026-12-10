"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { Button, Card, CardContent, FormField, Input } from "@sms/ui";

type AccountType = "student" | "parent" | "staff";

export function ForgotPasswordForm({
  schoolName,
  shortName,
  logoUrl,
}: {
  schoolName: string;
  shortName: string;
  logoUrl: string | null;
}) {
  const [accountType, setAccountType] = React.useState<AccountType>("student");
  const [step, setStep] = React.useState<1 | 2 | 3>(1);

  // Verification fields
  const [fullName, setFullName] = React.useState("");
  const [studentNumber, setStudentNumber] = React.useState("");
  const [guardianPhone, setGuardianPhone] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [email, setEmail] = React.useState("");

  // Step 2 reset fields
  const [resetToken, setResetToken] = React.useState("");
  const [newSecret, setNewSecret] = React.useState("");
  const [confirmSecret, setConfirmSecret] = React.useState("");

  const [error, setError] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(false);

  async function handleVerify(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const payload =
        accountType === "student"
          ? {
              step: "verify",
              accountType,
              studentNumber,
              fullName,
              guardianPhone,
            }
          : accountType === "parent"
            ? {
                step: "verify",
                accountType,
                phone,
                fullName,
                studentNumber,
              }
            : {
                step: "verify",
                accountType,
                email,
                phone,
                fullName,
              };

      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not verify your details.");
        return;
      }
      setResetToken(data.resetToken);
      setStep(2);
    } finally {
      setLoading(false);
    }
  }

  async function handleComplete(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (newSecret !== confirmSecret) {
      setError("New passwords or PINs do not match.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          step: "complete",
          resetToken,
          newSecret,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not reset password.");
        return;
      }
      setStep(3);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[var(--background)] flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md space-y-3">
        <div className="flex items-center justify-between text-sm">
          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 font-semibold text-[var(--primary)] hover:underline"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to log in
          </Link>
          <Link
            href="/"
            className="font-medium text-[var(--foreground-muted)] hover:text-[var(--foreground)]"
          >
            Main site
          </Link>
        </div>

        <Card className="border-t-4 border-t-[var(--primary)] shadow-md">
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
                Reset password or PIN
              </h1>
              <p className="mt-1 text-sm text-[var(--foreground-muted)]">
                {step === 1
                  ? "Verify your identity to unlock password reset."
                  : step === 2
                    ? "Identity verified. Choose your new password or PIN."
                    : "Your password or PIN has been updated."}
              </p>
            </div>

            {step === 1 ? (
              <form onSubmit={handleVerify} className="space-y-4">
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wider text-[var(--foreground-muted)] mb-2">
                    Account type
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        { id: "student", label: "Student" },
                        { id: "parent", label: "Parent" },
                        { id: "staff", label: "Teacher / Staff" },
                      ] as const
                    ).map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => {
                          setAccountType(tab.id);
                          setError(null);
                        }}
                        className={
                          accountType === tab.id
                            ? "rounded-lg bg-[var(--primary)] px-2 py-2 text-xs font-bold text-white"
                            : "rounded-lg border border-[var(--border)] bg-[var(--background)] px-2 py-2 text-xs font-semibold text-[var(--foreground-muted)] hover:border-[var(--primary)]"
                        }
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>
                </div>

                <FormField id="fp-name" label="Full name (as registered)" required>
                  <Input
                    id="fp-name"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="First and last name"
                    required
                  />
                </FormField>

                {accountType === "student" ? (
                  <>
                    <FormField id="fp-stid" label="Student ID number" required>
                      <Input
                        id="fp-stid"
                        value={studentNumber}
                        onChange={(e) => setStudentNumber(e.target.value)}
                        required
                      />
                    </FormField>
                    <FormField
                      id="fp-gphone"
                      label="Linked guardian phone (security check)"
                      required
                    >
                      <Input
                        id="fp-gphone"
                        value={guardianPhone}
                        onChange={(e) => setGuardianPhone(e.target.value)}
                        placeholder="0241234567"
                        required
                      />
                    </FormField>
                  </>
                ) : null}

                {accountType === "parent" ? (
                  <>
                    <FormField id="fp-pphone" label="Registered phone number" required>
                      <Input
                        id="fp-pphone"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="0241234567"
                        required
                      />
                    </FormField>
                    <FormField
                      id="fp-child-id"
                      label="Child's Student ID (security check)"
                      required
                    >
                      <Input
                        id="fp-child-id"
                        value={studentNumber}
                        onChange={(e) => setStudentNumber(e.target.value)}
                        required
                      />
                    </FormField>
                  </>
                ) : null}

                {accountType === "staff" ? (
                  <>
                    <FormField id="fp-email" label="Staff email address" required>
                      <Input
                        id="fp-email"
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                      />
                    </FormField>
                    <FormField
                      id="fp-sphone"
                      label="Registered phone number (security check)"
                      required
                    >
                      <Input
                        id="fp-sphone"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="0241234567"
                        required
                      />
                    </FormField>
                  </>
                ) : null}

                {error ? (
                  <p className="text-sm text-[var(--error)]" role="alert">
                    {error}
                  </p>
                ) : null}

                <div className="flex items-center gap-2 rounded-lg bg-[var(--background)] border border-[var(--border)] px-3 py-2 text-xs text-[var(--foreground-muted)]">
                  <ShieldCheck className="h-4 w-4 shrink-0 text-[#1e633e]" />
                  <span>
                    All 3 details must match your school record. Limited to 5
                    attempts per 15 minutes.
                  </span>
                </div>

                <Button type="submit" className="w-full" disabled={loading}>
                  {loading ? "Verifying..." : "Verify & continue"}
                </Button>
              </form>
            ) : null}

            {step === 2 ? (
              <form onSubmit={handleComplete} className="space-y-4">
                <FormField
                  id="fp-new"
                  label="New password or PIN"
                  hint="At least 6 characters"
                  required
                >
                  <Input
                    id="fp-new"
                    type="password"
                    value={newSecret}
                    onChange={(e) => setNewSecret(e.target.value)}
                    required
                  />
                </FormField>
                <FormField
                  id="fp-confirm"
                  label="Confirm new password or PIN"
                  required
                >
                  <Input
                    id="fp-confirm"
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
                  {loading ? "Saving..." : "Reset password"}
                </Button>
              </form>
            ) : null}

            {step === 3 ? (
              <div className="space-y-4 text-center">
                <p className="text-sm text-[var(--foreground-muted)]">
                  You can now sign in with your new password or PIN.
                </p>
                <Link href="/login" className="block">
                  <Button className="w-full">Go to log in</Button>
                </Link>
              </div>
            ) : null}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
