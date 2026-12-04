"use client";

import * as React from "react";
import { Button } from "@sms/ui";

export function PrintReportButton() {
  return (
    <Button onClick={() => window.print()} className="print:hidden">
      Print / Save PDF
    </Button>
  );
}
