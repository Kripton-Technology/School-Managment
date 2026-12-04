"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Button, useToast } from "@sms/ui";

export function RestoreVersionButton({
  schoolId,
  versionId,
}: {
  schoolId: string;
  versionId: string;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [loading, setLoading] = React.useState(false);

  async function handleRestore() {
    setLoading(true);
    try {
      const res = await fetch(`/api/schools/${schoolId}/restore`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ versionId }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast(data.error || "Could not restore version.", "error");
        return;
      }
      toast("Previous version restored.", "success");
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <Button
      variant="secondary"
      size="sm"
      disabled={loading}
      onClick={handleRestore}
    >
      {loading ? "Restoring..." : "Restore"}
    </Button>
  );
}
