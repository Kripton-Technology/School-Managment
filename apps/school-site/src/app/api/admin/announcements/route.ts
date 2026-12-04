import { NextResponse } from "next/server";
import { desc, eq, inArray } from "drizzle-orm";
import { z } from "zod";
import {
  createSchoolDb,
  schoolSchema,
  getEmailProvider,
  getSmsProvider,
} from "@sms/shared";
import { requireSchoolApiRole } from "@/lib/auth-guards";

const announcementSchema = z.object({
  title: z.string().min(2),
  body: z.string().min(4),
  audience: z.enum(["all", "class", "parents", "teachers"]).default("all"),
  classId: z.string().uuid().optional().nullable(),
  sendSms: z.boolean().default(false),
  sendEmail: z.boolean().default(false),
});

export async function GET() {
  const guard = await requireSchoolApiRole(["school_admin", "head_teacher"]);
  if (!guard.ok) return guard.response;

  const db = createSchoolDb();
  const rows = await db
    .select()
    .from(schoolSchema.announcements)
    .orderBy(desc(schoolSchema.announcements.createdAt))
    .limit(50);

  return NextResponse.json({ announcements: rows });
}

export async function POST(request: Request) {
  const guard = await requireSchoolApiRole(["school_admin", "head_teacher"]);
  if (!guard.ok) return guard.response;

  const body = await request.json();
  const parsed = announcementSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid announcement" },
      { status: 400 }
    );
  }

  const db = createSchoolDb();
  const d = parsed.data;

  const [created] = await db
    .insert(schoolSchema.announcements)
    .values({
      title: d.title.trim(),
      body: d.body.trim(),
      audience: d.audience,
      classId: d.classId || null,
      authorId: guard.session.user.id,
    })
    .returning();

  // Optional batched SMS / email dispatch behind interfaces
  if (d.sendSms || d.sendEmail) {
    const roles =
      d.audience === "parents"
        ? (["parent"] as const)
        : d.audience === "teachers"
          ? (["teacher", "class_teacher"] as const)
          : (["parent", "teacher", "class_teacher"] as const);

    const recipients = await db
      .select({
        id: schoolSchema.users.id,
        phone: schoolSchema.users.phone,
        email: schoolSchema.users.email,
      })
      .from(schoolSchema.users)
      .where(inArray(schoolSchema.users.role, [...roles]));

    const sms = getSmsProvider();
    const email = getEmailProvider();

    for (const r of recipients) {
      if (d.sendSms && r.phone) {
        await sms.send({ to: r.phone, message: `${d.title}: ${d.body}` });
      }
      if (d.sendEmail && r.email) {
        await email.send({ to: r.email, subject: d.title, text: d.body });
      }
      await db
        .insert(schoolSchema.notificationQueue)
        .values({
          recipientUserId: r.id,
          recipientPhone: r.phone,
          recipientEmail: r.email,
          channel: d.sendSms ? "sms" : "email",
          category: "announcement",
          title: d.title,
          body: d.body,
          status: "sent",
          batchKey: `ann:${created.id}`,
          sentAt: new Date(),
        })
        .onConflictDoNothing();
    }
  }

  return NextResponse.json({ announcement: created }, { status: 201 });
}
