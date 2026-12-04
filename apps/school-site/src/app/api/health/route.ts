import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({
    ok: true,
    app: "school-site",
    stage: 1,
    timestamp: new Date().toISOString(),
  });
}
