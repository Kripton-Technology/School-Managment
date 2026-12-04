import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({
    ok: true,
    app: "admin-app",
    stage: 1,
    timestamp: new Date().toISOString(),
  });
}
