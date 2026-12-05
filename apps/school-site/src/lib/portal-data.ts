import { and, asc, desc, eq } from "drizzle-orm";
import { type SchoolDb, schoolSchema } from "@sms/shared";

export async function verifyParentOwnsStudent(
  db: SchoolDb,
  parentUserId: string,
  studentId: string
): Promise<boolean> {
  const [link] = await db
    .select({ id: schoolSchema.parentStudents.id })
    .from(schoolSchema.parentStudents)
    .where(
      and(
        eq(schoolSchema.parentStudents.parentUserId, parentUserId),
        eq(schoolSchema.parentStudents.studentId, studentId)
      )
    )
    .limit(1);
  return Boolean(link);
}

export async function getStudentPortalData(db: SchoolDb, studentId: string) {
  const [student] = await db
    .select()
    .from(schoolSchema.students)
    .where(eq(schoolSchema.students.id, studentId))
    .limit(1);

  if (!student) return null;

  const [
    [cls],
    [currentTerm],
    [settings],
    [profile],
    subjects,
    summaries,
    recentScores,
    homework,
    attendance,
    notices,
  ] = await Promise.all([
    student.classId
      ? db
          .select()
          .from(schoolSchema.classes)
          .where(eq(schoolSchema.classes.id, student.classId))
          .limit(1)
      : Promise.resolve([]),
    db
      .select()
      .from(schoolSchema.terms)
      .where(eq(schoolSchema.terms.isCurrent, true))
      .limit(1),
    db.select().from(schoolSchema.schoolSettings).limit(1),
    db.select().from(schoolSchema.schoolProfile).limit(1),
    db.select().from(schoolSchema.subjects),
    db
      .select()
      .from(schoolSchema.runningSummaries)
      .where(eq(schoolSchema.runningSummaries.studentId, studentId)),
    db
      .select({
        scoreId: schoolSchema.scores.id,
        mark: schoolSchema.scores.mark,
        enteredAt: schoolSchema.scores.enteredAt,
        title: schoolSchema.assessments.title,
        maxMark: schoolSchema.assessments.maxMark,
        type: schoolSchema.assessments.type,
        date: schoolSchema.assessments.date,
        isVisible: schoolSchema.assessments.isVisible,
        subjectId: schoolSchema.assessments.subjectId,
      })
      .from(schoolSchema.scores)
      .innerJoin(
        schoolSchema.assessments,
        eq(schoolSchema.scores.assessmentId, schoolSchema.assessments.id)
      )
      .where(
        and(
          eq(schoolSchema.scores.studentId, studentId),
          eq(schoolSchema.assessments.isVisible, true)
        )
      )
      .orderBy(desc(schoolSchema.assessments.date))
      .limit(15),
    student.classId
      ? db
          .select()
          .from(schoolSchema.homeworkAssignments)
          .where(eq(schoolSchema.homeworkAssignments.classId, student.classId))
          .orderBy(asc(schoolSchema.homeworkAssignments.dueDate))
          .limit(5)
      : Promise.resolve([]),
    db
      .select({ status: schoolSchema.attendanceRecords.status })
      .from(schoolSchema.attendanceRecords)
      .where(eq(schoolSchema.attendanceRecords.studentId, studentId)),
    db
      .select()
      .from(schoolSchema.announcements)
      .orderBy(desc(schoolSchema.announcements.createdAt))
      .limit(3),
  ]);

  const subjectMap = new Map(subjects.map((s) => [s.id, s.name]));
  const showClassTests = settings?.showClassTests ?? true;

  const visibleScores = showClassTests
    ? recentScores.map((r) => ({
        id: r.scoreId,
        subject: subjectMap.get(r.subjectId) || "Subject",
        title: r.title,
        mark: r.mark,
        maxMark: r.maxMark,
        pct: r.maxMark > 0 ? Math.round((r.mark / r.maxMark) * 100) : 0,
        date: r.date,
      }))
    : [];

  const subjectAverages = summaries
    .filter((s) => !currentTerm || s.termId === currentTerm.id)
    .map((s) => ({
      subjectId: s.subjectId || "",
      subject: (s.subjectId && subjectMap.get(s.subjectId)) || "Subject",
      averagePct: s.averagePct,
      assessmentCount: s.assessmentCount,
    }));

  const presentCount = attendance.filter(
    (a) => a.status === "present" || a.status === "late"
  ).length;

  // Determine end-of-term result status
  let resultStatus:
    | "not_published"
    | "ready_to_view"
    | "pay_to_view"
    | "awaiting_settlement" = "not_published";

  if (currentTerm && (currentTerm.resultsPublished || cls?.resultsPublished)) {
    const [payment] = await db
      .select()
      .from(schoolSchema.paymentsLedger)
      .where(
        and(
          eq(schoolSchema.paymentsLedger.studentId, studentId),
          eq(schoolSchema.paymentsLedger.termId, currentTerm.id)
        )
      )
      .limit(1);

    const isUnlocked =
      (payment && (payment.status === "success" || payment.feeExempt)) ||
      (profile?.collectionMode === "school" &&
        (currentTerm.accessOpen || cls?.accessOpen));

    if (isUnlocked) {
      resultStatus = "ready_to_view";
    } else if (profile?.collectionMode === "school") {
      resultStatus = "awaiting_settlement";
    } else {
      resultStatus = "pay_to_view";
    }
  }

  return {
    student,
    className: cls?.name || "Unassigned",
    termName: currentTerm?.name || "Current Term",
    termId: currentTerm?.id || null,
    feeGhs: ((profile?.resultFeePesewas ?? 15000) / 100).toFixed(0),
    currency: profile?.currency || "GHS",
    recentScores: visibleScores,
    subjectAverages,
    homework: homework.map((h) => ({
      id: h.id,
      title: h.title,
      description: h.description,
      subject: subjectMap.get(h.subjectId) || "Subject",
      dueDate: h.dueDate,
      attachmentUrl: h.attachmentUrl,
    })),
    attendance: {
      present: presentCount,
      total: attendance.length,
    },
    notices,
    resultStatus,
  };
}
