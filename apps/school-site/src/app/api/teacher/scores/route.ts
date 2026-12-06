import { NextResponse } from "next/server";
import { and, desc, eq, inArray } from "drizzle-orm";
import { z } from "zod";
import {
  createSchoolDb,
  schoolSchema,
  computeRunningAveragePct,
  computeClassResults,
  GHANA_BASIC_GRADING,
  type StudentRawSubjectScore,
} from "@sms/shared";
import { requireSchoolApiRole } from "@/lib/auth-guards";

const createAssessmentSchema = z.object({
  action: z.literal("create_assessment"),
  classId: z.string().uuid(),
  subjectId: z.string().uuid(),
  type: z.enum(["class_test", "classwork", "homework", "quiz", "exam"]),
  title: z.string().min(2),
  maxMark: z.number().int().min(1).max(1000),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  isVisible: z.boolean().default(true),
});

const saveScoresSchema = z.object({
  action: z.literal("save_scores"),
  assessmentId: z.string().uuid(),
  reason: z.string().optional(),
  entries: z.array(
    z.object({
      studentId: z.string().uuid(),
      mark: z.number().int().min(0),
    })
  ),
});

export async function GET(request: Request) {
  const guard = await requireSchoolApiRole([
    "teacher",
    "class_teacher",
    "school_admin",
    "head_teacher",
  ]);
  if (!guard.ok) return guard.response;

  const { searchParams } = new URL(request.url);
  const classId = searchParams.get("classId") || "";
  const subjectId = searchParams.get("subjectId") || "";
  const assessmentId = searchParams.get("assessmentId") || "";

  const db = createSchoolDb();
  const [currentTerm] = await db
    .select()
    .from(schoolSchema.terms)
    .where(eq(schoolSchema.terms.isCurrent, true))
    .limit(1);

  if (!currentTerm || !classId || !subjectId) {
    return NextResponse.json({ assessments: [], students: [], scores: [] });
  }

  const assessments = await db
    .select()
    .from(schoolSchema.assessments)
    .where(
      and(
        eq(schoolSchema.assessments.classId, classId),
        eq(schoolSchema.assessments.subjectId, subjectId),
        eq(schoolSchema.assessments.termId, currentTerm.id)
      )
    )
    .orderBy(desc(schoolSchema.assessments.date));

  const students = await db
    .select({
      id: schoolSchema.students.id,
      studentNumber: schoolSchema.students.studentNumber,
      firstName: schoolSchema.students.firstName,
      lastName: schoolSchema.students.lastName,
    })
    .from(schoolSchema.students)
    .where(eq(schoolSchema.students.classId, classId));

  const targetId = assessmentId || assessments[0]?.id;
  const scores = targetId
    ? await db
        .select()
        .from(schoolSchema.scores)
        .where(eq(schoolSchema.scores.assessmentId, targetId))
    : [];

  return NextResponse.json({ assessments, students, scores });
}

export async function POST(request: Request) {
  const guard = await requireSchoolApiRole([
    "teacher",
    "class_teacher",
    "school_admin",
    "head_teacher",
  ]);
  if (!guard.ok) return guard.response;

  const body = await request.json();
  const db = createSchoolDb();

  if (body.action === "create_assessment") {
    const parsed = createAssessmentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid assessment" },
        { status: 400 }
      );
    }

    const [currentTerm] = await db
      .select()
      .from(schoolSchema.terms)
      .where(eq(schoolSchema.terms.isCurrent, true))
      .limit(1);

    if (!currentTerm) {
      return NextResponse.json(
        { error: "No active term found" },
        { status: 400 }
      );
    }

    const [created] = await db
      .insert(schoolSchema.assessments)
      .values({
        classId: parsed.data.classId,
        subjectId: parsed.data.subjectId,
        termId: currentTerm.id,
        teacherId: guard.session.user.id,
        type: parsed.data.type,
        title: parsed.data.title.trim(),
        maxMark: parsed.data.maxMark,
        date: parsed.data.date,
        isVisible: parsed.data.isVisible,
      })
      .returning();

    return NextResponse.json({ assessment: created }, { status: 201 });
  }

  if (body.action === "save_scores") {
    const parsed = saveScoresSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid scores payload" },
        { status: 400 }
      );
    }

    const [assessment] = await db
      .select()
      .from(schoolSchema.assessments)
      .where(eq(schoolSchema.assessments.id, parsed.data.assessmentId))
      .limit(1);

    if (!assessment) {
      return NextResponse.json(
        { error: "Assessment not found" },
        { status: 404 }
      );
    }

    for (const entry of parsed.data.entries) {
      if (entry.mark > assessment.maxMark) {
        return NextResponse.json(
          {
            error: `Mark ${entry.mark} exceeds maximum mark ${assessment.maxMark}`,
          },
          { status: 400 }
        );
      }
    }

    const [settings] = await db.select().from(schoolSchema.schoolSettings).limit(1);
    const editWindowMs = (settings?.scoreEditWindowHours ?? 48) * 3600 * 1000;

    const existingScores = await db
      .select()
      .from(schoolSchema.scores)
      .where(eq(schoolSchema.scores.assessmentId, assessment.id));
    const existingByStudent = new Map(
      existingScores.map((s) => [s.studentId, s])
    );

    // Check 48h edit window
    const now = Date.now();
    for (const entry of parsed.data.entries) {
      const prev = existingByStudent.get(entry.studentId);
      if (
        prev &&
        prev.mark !== entry.mark &&
        now - prev.enteredAt.getTime() > editWindowMs &&
        !parsed.data.reason?.trim()
      ) {
        return NextResponse.json(
          {
            error:
              "Edit window has passed. Provide a reason to update existing scores.",
            requiresReason: true,
          },
          { status: 400 }
        );
      }
    }

    for (const entry of parsed.data.entries) {
      const prev = existingByStudent.get(entry.studentId);
      if (prev) {
        if (prev.mark !== entry.mark) {
          await db
            .update(schoolSchema.scores)
            .set({ mark: entry.mark, updatedAt: new Date() })
            .where(eq(schoolSchema.scores.id, prev.id));

          await db.insert(schoolSchema.scoreEditHistory).values({
            scoreId: prev.id,
            previousMark: prev.mark,
            newMark: entry.mark,
            editedByUserId: guard.session.user.id,
            reason: parsed.data.reason?.trim() || null,
          });
          await db.insert(schoolSchema.auditLogs).values({
            actorId: guard.session.user.id,
            actorRole: guard.session.user.role,
            action: "score.updated",
            targetType: "score",
            targetId: prev.id,
            reason: parsed.data.reason?.trim() || null,
            details: { previousMark: prev.mark, newMark: entry.mark },
          });
        }
      } else {
        await db.insert(schoolSchema.scores).values({
          assessmentId: assessment.id,
          studentId: entry.studentId,
          mark: entry.mark,
          enteredByUserId: guard.session.user.id,
        });
      }
    }

    // Refresh cached runningSummaries for affected students in this subject + term
    const studentIds = parsed.data.entries.map((e) => e.studentId);
    if (studentIds.length > 0) {
      const subjectAssessments = await db
        .select()
        .from(schoolSchema.assessments)
        .where(
          and(
            eq(schoolSchema.assessments.classId, assessment.classId),
            eq(schoolSchema.assessments.subjectId, assessment.subjectId),
            eq(schoolSchema.assessments.termId, assessment.termId),
            eq(schoolSchema.assessments.isVisible, true)
          )
        );
      const assessIds = subjectAssessments.map((a) => a.id);
      const assessMap = new Map(subjectAssessments.map((a) => [a.id, a]));

      const allStudentScores =
        assessIds.length > 0
          ? await db
              .select()
              .from(schoolSchema.scores)
              .where(
                and(
                  inArray(schoolSchema.scores.assessmentId, assessIds),
                  inArray(schoolSchema.scores.studentId, studentIds)
                )
              )
          : [];

      for (const sid of studentIds) {
        const stuScores = allStudentScores
          .filter((s) => s.studentId === sid)
          .map((s) => ({
            mark: s.mark,
            maxMark: assessMap.get(s.assessmentId)?.maxMark ?? 100,
            weight: assessMap.get(s.assessmentId)?.weight ?? 100,
          }));
        const avgPct = computeRunningAveragePct(stuScores);

        await db
          .insert(schoolSchema.runningSummaries)
          .values({
            studentId: sid,
            termId: assessment.termId,
            subjectId: assessment.subjectId,
            averagePct: avgPct,
            assessmentCount: stuScores.length,
            updatedAt: new Date(),
          })
          .onConflictDoUpdate({
            target: [
              schoolSchema.runningSummaries.studentId,
              schoolSchema.runningSummaries.termId,
              schoolSchema.runningSummaries.subjectId,
            ],
            set: {
              averagePct: avgPct,
              assessmentCount: stuScores.length,
              updatedAt: new Date(),
            },
          });
      }

      // Queue batched parent notification (one per student per assessment batch)
      if (assessment.isVisible) {
        const parentLinks = await db
          .select({
            studentId: schoolSchema.parentStudents.studentId,
            parentUserId: schoolSchema.parentStudents.parentUserId,
          })
          .from(schoolSchema.parentStudents)
          .where(inArray(schoolSchema.parentStudents.studentId, studentIds));

        for (const link of parentLinks) {
          const entry = parsed.data.entries.find(
            (e) => e.studentId === link.studentId
          );
          if (!entry) continue;
          await db.insert(schoolSchema.notificationQueue).values({
            recipientUserId: link.parentUserId,
            channel: "in_app",
            category: "score_posted",
            title: `New score: ${assessment.title}`,
            body: `Score recorded: ${entry.mark} / ${assessment.maxMark}`,
            batchKey: `score:${assessment.id}:${link.studentId}`,
            status: "pending",
          });
        }
      }
    }

    return NextResponse.json({ ok: true, saved: parsed.data.entries.length });
  }

  if (body.action === "toggle_visibility") {
    const assessmentId = String(body.assessmentId || "");
    const isVisible = Boolean(body.isVisible);
    await db
      .update(schoolSchema.assessments)
      .set({ isVisible })
      .where(eq(schoolSchema.assessments.id, assessmentId));
    return NextResponse.json({ ok: true, isVisible });
  }

  if (body.action === "submit_review") {
    const assessmentId = String(body.assessmentId || "");
    await db
      .update(schoolSchema.assessments)
      .set({ submittedForReview: true })
      .where(eq(schoolSchema.assessments.id, assessmentId));
    return NextResponse.json({ ok: true });
  }

  if (body.action === "delete_assessment") {
    const assessmentId = String(body.assessmentId || "");
    await db
      .delete(schoolSchema.assessments)
      .where(eq(schoolSchema.assessments.id, assessmentId));
    return NextResponse.json({ ok: true });
  }

  if (body.action === "preview_subject") {
    const classId = String(body.classId || "");
    const subjectId = String(body.subjectId || "");
    const [currentTerm] = await db
      .select()
      .from(schoolSchema.terms)
      .where(eq(schoolSchema.terms.isCurrent, true))
      .limit(1);

    if (!currentTerm || !classId || !subjectId) {
      return NextResponse.json({ error: "Missing parameters" }, { status: 400 });
    }

    const [students, [subject], assessments, [settings], [scale]] =
      await Promise.all([
        db
          .select()
          .from(schoolSchema.students)
          .where(
            and(
              eq(schoolSchema.students.classId, classId),
              eq(schoolSchema.students.isActive, true)
            )
          ),
        db
          .select()
          .from(schoolSchema.subjects)
          .where(eq(schoolSchema.subjects.id, subjectId))
          .limit(1),
        db
          .select()
          .from(schoolSchema.assessments)
          .where(
            and(
              eq(schoolSchema.assessments.classId, classId),
              eq(schoolSchema.assessments.subjectId, subjectId),
              eq(schoolSchema.assessments.termId, currentTerm.id)
            )
          ),
        db.select().from(schoolSchema.schoolSettings).limit(1),
        db
          .select()
          .from(schoolSchema.gradingScales)
          .where(eq(schoolSchema.gradingScales.isDefault, true))
          .limit(1),
      ]);

    const assessIds = assessments.map((a) => a.id);
    const scoreRows =
      assessIds.length > 0
        ? await db
            .select()
            .from(schoolSchema.scores)
            .where(inArray(schoolSchema.scores.assessmentId, assessIds))
        : [];

    const rawScores: StudentRawSubjectScore[] = [];
    for (const stu of students) {
      const classAssessments: Array<{ mark: number; maxMark: number }> = [];
      const examAssessments: Array<{ mark: number; maxMark: number }> = [];
      for (const a of assessments) {
        const sc = scoreRows.find(
          (r) => r.assessmentId === a.id && r.studentId === stu.id
        );
        if (!sc) continue;
        if (a.type === "exam") {
          examAssessments.push({ mark: sc.mark, maxMark: a.maxMark });
        } else {
          classAssessments.push({ mark: sc.mark, maxMark: a.maxMark });
        }
      }
      if (classAssessments.length > 0 || examAssessments.length > 0) {
        rawScores.push({
          studentId: stu.id,
          subjectId,
          subjectName: subject?.name || "Subject",
          classAssessments,
          examAssessments,
        });
      }
    }

    const computed = computeClassResults({
      studentIds: students.map((s) => s.id),
      rawScores,
      classScoreWeight: settings?.classScoreWeight ?? 30,
      examScoreWeight: settings?.examScoreWeight ?? 70,
      gradingRules: scale?.rules ?? GHANA_BASIC_GRADING,
    });

    const studentMap = new Map(students.map((s) => [s.id, s]));
    const rows = computed
      .map((c) => {
        const stu = studentMap.get(c.studentId);
        const sub = c.subjectBreakdown[0];
        return {
          studentId: c.studentId,
          studentNumber: stu?.studentNumber || "-",
          studentName: stu ? `${stu.firstName} ${stu.lastName}` : "-",
          classScore: sub?.classScore ?? 0,
          examScore: sub?.examScore ?? 0,
          totalScore: sub?.totalScore ?? 0,
          grade: sub?.grade ?? "-",
          position: c.positionInClass,
        };
      })
      .sort((a, b) => a.position - b.position);

    return NextResponse.json({ preview: rows });
  }

  return NextResponse.json({ error: "Invalid action" }, { status: 400 });
}
