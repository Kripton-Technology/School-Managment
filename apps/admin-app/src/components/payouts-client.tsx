"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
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
  ResponsiveTable,
  Select,
  useToast,
} from "@sms/ui";

interface SchoolOpt {
  id: string;
  name: string;
  collectionMode: string;
}

export function PayoutsAndSettlementsClient({
  schools,
  initialPayouts,
  initialSettlements,
}: {
  schools: SchoolOpt[];
  initialPayouts: Array<{
    id: string;
    schoolName: string;
    termName: string;
    amountGhs: string;
    reference: string;
    paidAt: string;
  }>;
  initialSettlements: Array<{
    id: string;
    schoolName: string;
    termName: string;
    paidGhs: string;
    reference: string;
    status: string;
  }>;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [schoolId, setSchoolId] = React.useState(schools[0]?.id || "");
  const [termName, setTermName] = React.useState("Term 1");
  const [amountGhs, setAmountGhs] = React.useState("");
  const [reference, setReference] = React.useState("");
  const [settlementStatus, setSettlementStatus] = React.useState<
    "partial" | "settled"
  >("settled");
  const [openAccess, setOpenAccess] = React.useState(true);
  const [busy, setBusy] = React.useState(false);

  async function recordPayout(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await fetch("/api/payouts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "record_payout",
          schoolId,
          termName,
          amountGhs: Number(amountGhs),
          reference,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast(data.error || "Could not record payout.", "error");
        return;
      }
      toast("Payout recorded.", "success");
      setAmountGhs("");
      setReference("");
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function recordSettlement(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await fetch("/api/payouts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "record_settlement",
          schoolId,
          termName,
          paidGhs: Number(amountGhs),
          reference,
          status: settlementStatus,
          openTermAccess: openAccess,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast(data.error || "Could not record settlement.", "error");
        return;
      }
      toast("School settlement recorded.", "success");
      setAmountGhs("");
      setReference("");
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Payouts and settlements"
        description="Track Mode A payouts to schools and Mode B settlements paid by schools."
      />

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Record payout (Mode A)</CardTitle>
            <CardDescription>
              Mark a school&apos;s share as paid out.
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-4">
            <form onSubmit={recordPayout} className="space-y-3">
              <FormField id="po-sch" label="School">
                <Select
                  id="po-sch"
                  value={schoolId}
                  onChange={(e) => setSchoolId(e.target.value)}
                >
                  {schools.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.collectionMode})
                    </option>
                  ))}
                </Select>
              </FormField>
              <FormField id="po-term" label="Term">
                <Input
                  id="po-term"
                  value={termName}
                  onChange={(e) => setTermName(e.target.value)}
                  required
                />
              </FormField>
              <FormField id="po-amt" label="Amount (GHS)">
                <Input
                  id="po-amt"
                  type="number"
                  step="0.01"
                  value={amountGhs}
                  onChange={(e) => setAmountGhs(e.target.value)}
                  required
                />
              </FormField>
              <FormField id="po-ref" label="Transfer reference">
                <Input
                  id="po-ref"
                  value={reference}
                  onChange={(e) => setReference(e.target.value)}
                  required
                />
              </FormField>
              <Button type="submit" disabled={busy || schools.length === 0}>
                Record payout
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Record settlement (Mode B)</CardTitle>
            <CardDescription>
              Mark a school-collected term as settled and open results.
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-4">
            <form onSubmit={recordSettlement} className="space-y-3">
              <FormField id="st-status" label="Settlement status">
                <Select
                  id="st-status"
                  value={settlementStatus}
                  onChange={(e) =>
                    setSettlementStatus(e.target.value as "partial" | "settled")
                  }
                >
                  <option value="settled">Settled (full)</option>
                  <option value="partial">Partial</option>
                </Select>
              </FormField>
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={openAccess}
                  onChange={(e) => setOpenAccess(e.target.checked)}
                />
                Open term result access for students now
              </label>
              <Button
                type="submit"
                variant="secondary"
                disabled={busy || schools.length === 0}
              >
                Record settlement
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Recent payouts</CardTitle>
        </CardHeader>
        <CardContent className="pt-4">
          <ResponsiveTable
            data={initialPayouts}
            getRowKey={(p) => p.id}
            columns={[
              { key: "school", header: "School", render: (p) => p.schoolName },
              { key: "term", header: "Term", render: (p) => p.termName },
              {
                key: "amt",
                header: "Amount (GHS)",
                numeric: true,
                render: (p) => p.amountGhs,
              },
              { key: "ref", header: "Reference", render: (p) => p.reference },
              { key: "date", header: "Date", render: (p) => p.paidAt },
            ]}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Mode B settlements</CardTitle>
        </CardHeader>
        <CardContent className="pt-4">
          <ResponsiveTable
            data={initialSettlements}
            getRowKey={(s) => s.id}
            columns={[
              { key: "school", header: "School", render: (s) => s.schoolName },
              { key: "term", header: "Term", render: (s) => s.termName },
              {
                key: "amt",
                header: "Paid (GHS)",
                numeric: true,
                render: (s) => s.paidGhs,
              },
              {
                key: "status",
                header: "Status",
                render: (s) => (
                  <Badge
                    variant={s.status === "settled" ? "success" : "warning"}
                  >
                    {s.status}
                  </Badge>
                ),
              },
            ]}
          />
        </CardContent>
      </Card>
    </div>
  );
}
