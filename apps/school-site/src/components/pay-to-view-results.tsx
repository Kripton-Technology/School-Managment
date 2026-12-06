"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  PageHeader,
  ResponsiveTable,
  useToast,
} from "@sms/ui";
import { StudentParentShell } from "./student-parent-shell";

export function PayToViewResults({
  mode,
  schoolName,
  userName,
  studentId,
  studentName,
  termName,
  currency,
  feeGhs,
  resultStatus,
  paystackReference,
  subjectAverages = [],
}: {
  mode: "student" | "parent";
  schoolName: string;
  userName: string;
  studentId: string;
  studentName: string;
  termName: string;
  currency: string;
  feeGhs: string;
  resultStatus:
    | "not_published"
    | "ready_to_view"
    | "pay_to_view"
    | "awaiting_settlement";
  paystackReference?: string;
  subjectAverages?: Array<{
    subjectId: string;
    subject: string;
    averagePct: number;
    assessmentCount: number;
  }>;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [loading, setLoading] = React.useState(false);

  React.useEffect(() => {
    if (!paystackReference || resultStatus === "ready_to_view") return;

    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        const res = await fetch("/api/payments/verify", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            reference: paystackReference,
            studentId,
          }),
        });
        const data = await res.json();
        if (!cancelled && res.ok && data.unlocked) {
          toast("Payment confirmed. Results unlocked.", "success");
          router.refresh();
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [paystackReference, resultStatus, studentId, router, toast]);

  async function handlePay() {
    setLoading(true);
    try {
      const res = await fetch("/api/payments/init", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ studentId }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast(data.error || "Could not start payment.", "error");
        return;
      }
      if (data.authorizationUrl) {
        window.location.href = data.authorizationUrl;
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <StudentParentShell mode={mode} schoolName={schoolName} userName={userName}>
      <PageHeader
        title="End of term results"
        description={`${studentName} · ${termName}`}
      />

      <Card className="max-w-lg">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>{studentName}</CardTitle>
            <Badge
              variant={
                resultStatus === "ready_to_view"
                  ? "success"
                  : resultStatus === "pay_to_view"
                    ? "warning"
                    : "neutral"
              }
            >
              {resultStatus === "ready_to_view"
                ? "Unlocked"
                : resultStatus === "pay_to_view"
                  ? "Payment required"
                  : resultStatus === "awaiting_settlement"
                    ? "Awaiting settlement"
                    : "Not published"}
            </Badge>
          </div>
          <CardDescription>{termName}</CardDescription>
        </CardHeader>
        <CardContent className="pt-4 space-y-4">
          {resultStatus === "not_published" ? (
            <p className="text-base text-[var(--foreground-muted)]">
              Results have not been published by the head teacher yet. Check
              back soon.
            </p>
          ) : null}

          {resultStatus === "awaiting_settlement" ? (
            <p className="text-base text-[var(--foreground-muted)]">
              This school collects result fees directly. Your results will open
              once the school completes settlement.
            </p>
          ) : null}

          {resultStatus === "pay_to_view" ? (
            <div className="space-y-4">
              <div className="rounded-[var(--radius-sm)] border border-[var(--border)] p-4">
                <div className="text-sm text-[var(--foreground-muted)]">
                  Result access fee
                </div>
                <div className="text-2xl font-semibold tabular-nums">
                  {currency} {feeGhs}
                </div>
                <div className="mt-1 text-xs text-[var(--foreground-muted)]">
                  Pay with Mobile Money (MTN, Telecel, AT) or Card. Unlocks
                  permanently for this term.
                </div>
              </div>
              <Button
                className="w-full"
                disabled={loading}
                onClick={handlePay}
              >
                {loading
                  ? "Connecting to Paystack..."
                  : `Pay ${currency} ${feeGhs}`}
              </Button>
            </div>
          ) : null}

          {resultStatus === "ready_to_view" ? (
            <div className="space-y-4">
              <p className="text-base text-[var(--foreground-muted)]">
                Your report card is unlocked for {termName}.
              </p>
              <Link href={`/results/${studentId}`}>
                <Button className="w-full">View official report card</Button>
              </Link>
            </div>
          ) : null}
        </CardContent>
      </Card>

      {subjectAverages.length > 0 ? (
        <Card className="mt-6">
          <CardHeader>
            <CardTitle>Subject running averages</CardTitle>
            <CardDescription>
              Overall classwork and test averages entered by your teachers.
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-4">
            <ResponsiveTable
              data={subjectAverages}
              getRowKey={(r) => r.subjectId}
              columns={[
                { key: "sub", header: "Subject", render: (r) => r.subject },
                {
                  key: "count",
                  header: "Assessments",
                  numeric: true,
                  render: (r) => r.assessmentCount,
                },
                {
                  key: "avg",
                  header: "Average",
                  numeric: true,
                  render: (r) => `${r.averagePct}%`,
                },
              ]}
            />
          </CardContent>
        </Card>
      ) : null}
    </StudentParentShell>
  );
}
