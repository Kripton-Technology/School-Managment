import { revalidatePath, revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { verifyInternalSignature } from "@sms/shared";

export async function POST(request: Request) {
  const secret = process.env.INTERNAL_API_SECRET;
  if (!secret) {
    return NextResponse.json(
      { error: "INTERNAL_API_SECRET not configured" },
      { status: 500 }
    );
  }

  const signature = request.headers.get("x-internal-signature") || "";
  const rawBody = await request.text();

  if (!verifyInternalSignature(rawBody, signature, secret)) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }

  revalidateTag("school-profile");
  revalidatePath("/");
  revalidatePath("/login");

  return NextResponse.json({ revalidated: true, timestamp: Date.now() });
}
