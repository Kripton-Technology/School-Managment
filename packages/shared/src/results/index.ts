import type { GradingRule, SubjectResultItem } from "../db/schema/school";

export function computeGradeFromRules(
  score: number,
  rules: GradingRule[]
): { grade: string; remark: string } {
  const rounded = Math.round(score);
  for (const rule of rules) {
    if (rounded >= rule.minScore && rounded <= rule.maxScore) {
      return { grade: rule.grade, remark: rule.remark };
    }
  }
  return { grade: "-", remark: "" };
}

export function computeRunningAveragePct(
  entries: Array<{ mark: number; maxMark: number; weight?: number }>
): number {
  if (entries.length === 0) return 0;
  let weightedSum = 0;
  let totalWeight = 0;

  for (const e of entries) {
    if (e.maxMark <= 0) continue;
    const pct = (e.mark / e.maxMark) * 100;
    const w = e.weight && e.weight > 0 ? e.weight : 1;
    weightedSum += pct * w;
    totalWeight += w;
  }

  if (totalWeight === 0) return 0;
  return Math.round(weightedSum / totalWeight);
}

export interface StudentRawSubjectScore {
  studentId: string;
  subjectId: string;
  subjectName: string;
  classAssessments: Array<{ mark: number; maxMark: number }>;
  examAssessments: Array<{ mark: number; maxMark: number }>;
}

export interface ComputedStudentResult {
  studentId: string;
  overallScore: number;
  overallAveragePct: number;
  overallGrade: string;
  positionInClass: number;
  classSize: number;
  classAveragePct: number;
  subjectBreakdown: SubjectResultItem[];
}

export function computeClassResults(params: {
  studentIds: string[];
  rawScores: StudentRawSubjectScore[];
  classScoreWeight: number;
  examScoreWeight: number;
  gradingRules: GradingRule[];
}): ComputedStudentResult[] {
  const { studentIds, rawScores, classScoreWeight, examScoreWeight, gradingRules } =
    params;

  if (studentIds.length === 0) return [];

  // Group by subject to compute subject highest & lowest
  const subjectTotalsMap = new Map<string, number[]>();
  const perStudentSubject = new Map<
    string,
    Array<{
      subjectId: string;
      subjectName: string;
      classScore: number;
      examScore: number;
      totalScore: number;
    }>
  >();

  for (const sid of studentIds) {
    perStudentSubject.set(sid, []);
  }

  for (const item of rawScores) {
    const classAvgPct = computeRunningAveragePct(item.classAssessments);
    const examAvgPct = computeRunningAveragePct(item.examAssessments);
    const classScore = Math.round((classAvgPct / 100) * classScoreWeight);
    const examScore = Math.round((examAvgPct / 100) * examScoreWeight);
    const totalScore = Math.min(100, classScore + examScore);

    const list = perStudentSubject.get(item.studentId);
    if (list) {
      list.push({
        subjectId: item.subjectId,
        subjectName: item.subjectName,
        classScore,
        examScore,
        totalScore,
      });
    }

    const totals = subjectTotalsMap.get(item.subjectId) ?? [];
    totals.push(totalScore);
    subjectTotalsMap.set(item.subjectId, totals);
  }

  const intermediate = studentIds.map((studentId) => {
    const subs = perStudentSubject.get(studentId) ?? [];
    const subjectBreakdown: SubjectResultItem[] = subs.map((s) => {
      const allTotals = subjectTotalsMap.get(s.subjectId) ?? [s.totalScore];
      const { grade, remark } = computeGradeFromRules(
        s.totalScore,
        gradingRules
      );
      return {
        subjectId: s.subjectId,
        subjectName: s.subjectName,
        classScore: s.classScore,
        examScore: s.examScore,
        totalScore: s.totalScore,
        grade,
        remark,
        subjectHighest: Math.max(...allTotals),
        subjectLowest: Math.min(...allTotals),
      };
    });

    const overallScore = subjectBreakdown.reduce(
      (sum, s) => sum + s.totalScore,
      0
    );
    const overallAveragePct =
      subjectBreakdown.length > 0
        ? Math.round(overallScore / subjectBreakdown.length)
        : 0;
    const { grade: overallGrade } = computeGradeFromRules(
      overallAveragePct,
      gradingRules
    );

    return {
      studentId,
      overallScore,
      overallAveragePct,
      overallGrade,
      subjectBreakdown,
    };
  });

  const classAveragePct = Math.round(
    intermediate.reduce((sum, r) => sum + r.overallAveragePct, 0) /
      intermediate.length
  );

  // Rank descending by overallAveragePct (tie-aware)
  const sorted = [...intermediate].sort(
    (a, b) => b.overallAveragePct - a.overallAveragePct
  );
  const positionMap = new Map<string, number>();
  let currentRank = 1;
  for (let i = 0; i < sorted.length; i++) {
    if (
      i > 0 &&
      sorted[i].overallAveragePct < sorted[i - 1].overallAveragePct
    ) {
      currentRank = i + 1;
    }
    positionMap.set(sorted[i].studentId, currentRank);
  }

  return intermediate.map((r) => ({
    ...r,
    positionInClass: positionMap.get(r.studentId) ?? 1,
    classSize: intermediate.length,
    classAveragePct,
  }));
}
