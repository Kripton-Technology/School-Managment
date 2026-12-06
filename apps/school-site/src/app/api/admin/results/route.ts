import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { and, eq, inArray } from "drizzle-orm";
import {
  createSchoolDb,
  schoolSchema,
  computeClassResults,
  GHANA_BASIC_GRADING,
  type StudentRawSubjectScore,
} from "@sms/shared";
import { requireSchoolApiRole } from "@/lib/auth-guards";

async function computeClassPreviewData(
  db: ReturnType<typeof createSchoolDb>,
  classId: string,
  termId: string
) {
  const [
    students,
    subjects,
    assessments,
    [settings],
    [scale],
    attendanceRows,
  ] = await Promise.all([
    db
      .select()
      .from(schoolSchema.students)
      .where(
        and(
          eq(schoolSchema.students.classId, classId),
          eq(schoolSchema.students.isActive, true)
        )
      ),
    db.select().from(schoolSchema.subjects),
    db
      .select()
      .from(schoolSchema.assessments)
      .where(
        and(
          eq(schoolSchema.assessments.classId, classId),
          eq(schoolSchema.assessments.termId, termId)
        )
      ),
    db.select().from(schoolSchema.schoolSettings).limit(1),
    db
      .select()
      .from(schoolSchema.gradingScales)
      .where(eq(schoolSchema.gradingScales.isDefault, true))
      .limit(1),
    db
      .select()
      .from(schoolSchema.attendanceRecords)
      .where(
        and(
          eq(schoolSchema.attendanceRecords.classId, classId),
          eq(schoolSchema.attendanceRecords.termId, termId)
        )
      ),
  ]);

  const assessIds = assessments.map((a) => a.id);
  const scoreRows =
    assessIds.length > 0
      ? await db
          .select()
          .from(schoolSchema.scores)
          .where(inArray(schoolSchema.scores.assessmentId, assessIds))
      : [];

  const subjectMap = new Map(subjects.map((s) => [s.id, s.name]));
  const rawScores: StudentRawSubjectScore[] = [];

  for (const stu of students) {
    for (const sub of subjects) {
      const subAssessments = assessments.filter((a) => a.subjectId === sub.id);
      if (subAssessments.length === 0) continue;

      const classAssessments: Array<{ mark: number; maxMark: number }> = [];
      const examAssessments: Array<{ mark: number; maxMark: number }> = [];

      for (const a of subAssessments) {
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
          subjectId: sub.id,
          subjectName: subjectMap.get(sub.id) || sub.name,
          classAssessments,
          examAssessments,
        });
      }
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

  return {
    students,
    attendanceRows,
    computed: computed.map((c) => {
      const stu = studentMap.get(c.studentId);
      return {
        ...c,
        studentNumber: stu?.studentNumber || "-",
        studentName: stu ? `${stu.firstName} ${stu.lastName}` : "-",
      };
    }),
  };
}

export async function POST(request: Request) {
  const guard = await requireSchoolApiRole(["school_admin", "head_teacher"]);
  if (!guard.ok) return guard.response;

  const body = await request.json();
  const db = createSchoolDb();

  if (body.action === "grant_exemption") {
    const studentId = String(body.studentId || "");
    const reason = String(body.reason || "Scholarship / Exempt");
    const [term] = await db
      .select()
      .from(schoolSchema.terms)
      .where(eq(schoolSchema.terms.isCurrent, true))
      .limit(1);

    if (!term || !studentId) {
      return NextResponse.json({ error: "Invalid request" }, { status: 400 });
    }

    await db
      .insert(schoolSchema.paymentsLedger)
      .values({
        studentId,
        termId: term.id,
        amountPesewas: 0,
        platformSharePesewas: 0,
        schoolSharePesewas: 0,
        provider: "waiver",
        providerReference: `EXEMPT-${term.id.slice(0, 6)}-${studentId.slice(0, 6)}`,
        status: "success",
        feeExempt: true,
        exemptReason: reason,
        paidAt: new Date(),
      })
      .onConflictDoNothing();

    return NextResponse.json({ ok: true });
  }

  if (body.action === "preview_class") {
    const classId = String(body.classId || "");
    const [term] = await db
      .select()
      .from(schoolSchema.terms)
      .where(eq(schoolSchema.terms.isCurrent, true))
      .limit(1);

    if (!term || !classId) {
      return NextResponse.json(
        { error: "Class and active term are required" },
        { status: 400 }
      );
    }

    const preview = await computeClassPreviewData(db, classId, term.id);
    return NextResponse.json({
      results: preview.computed.sort(
        (a, b) => a.positionInClass - b.positionInClass
      ),
    });
  }

  if (body.action === "unpublish_class") {
    const classId = String(body.classId || "");
    await db
      .update(schoolSchema.classes)
      .set({ resultsPublished: false })
      .where(eq(schoolSchema.classes.id, classId));
    return NextResponse.json({ ok: true });
  }

  if (body.action === "publish_class") {
    const classId = String(body.classId || "");
    const [term] = await db
      .select()
      .from(schoolSchema.terms)
      .where(eq(schoolSchema.terms.isCurrent, true))
      .limit(1);

    if (!term || !classId) {
      return NextResponse.json(
        { error: "Class and active term are required" },
        { status: 400 }
      );
    }

    const { computed, attendanceRows } = await computeClassPreviewData(
      db,
      classId,
      term.id
    );

    for (const res of computed) {
      const stuAtt = attendanceRows.filter((a) => a.studentId === res.studentId);
      const present = stuAtt.filter(
        (a) => a.status === "present" || a.status === "late"
      ).length;

      await db
        .insert(schoolSchema.resultSummaries)
        .values({
          studentId: res.studentId,
          classId,
          termId: term.id,
          overallScore: res.overallScore,
          overallAveragePct: res.overallAveragePct,
          overallGrade: res.overallGrade,
          positionInClass: res.positionInClass,
          classSize: res.classSize,
          classAveragePct: res.classAveragePct,
          subjectBreakdown: res.subjectBreakdown,
          attendancePresent: present,
          attendanceTotal: stuAtt.length,
          verificationToken: randomBytes(12).toString("hex"),
          publishedAt: new Date(),
        })
        .onConflictDoUpdate({
          target: [
            schoolSchema.resultSummaries.studentId,
            schoolSchema.resultSummaries.termId,
          ],
          set: {
            classId,
            overallScore: res.overallScore,
            overallAveragePct: res.overallAveragePct,
            overallGrade: res.overallGrade,
            positionInClass: res.positionInClass,
            classSize: res.classSize,
            classAveragePct: res.classAveragePct,
            subjectBreakdown: res.subjectBreakdown,
            attendancePresent: present,
            attendanceTotal: stuAtt.length,
            publishedAt: new Date(),
          },
        });
    }

    await db
      .update(schoolSchema.classes)
      .set({ resultsPublished: true })
      .where(eq(schoolSchema.classes.id, classId));

    await db.insert(schoolSchema.auditLogs).values({
      actorId: guard.session.user.id,
      actorRole: guard.session.user.role,
      action: "results.class.published",
      targetType: "class",
      targetId: classId,
      details: { studentsComputed: computed.length },
    });

    return NextResponse.json({ ok: true, count: computed.length });
  }

  return NextResponse.json({ error: "Invalid action" }, { status: 400 });
}
