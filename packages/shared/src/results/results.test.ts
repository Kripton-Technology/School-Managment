import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { computeClassResults } from "./index.ts";
import { GHANA_BASIC_GRADING } from "../onboarding/index.ts";
import { computeRevenueSplit } from "../providers/paystack.ts";
import { detectTimetableClash } from "../timetable/index.ts";

describe("Pre-computed results and grading", () => {
  it("computes 30/70 totals, grades, ties, and subject highest/lowest", () => {
    const results = computeClassResults({
      studentIds: ["s1", "s2", "s3"],
      classScoreWeight: 30,
      examScoreWeight: 70,
      gradingRules: GHANA_BASIC_GRADING,
      rawScores: [
        {
          studentId: "s1",
          subjectId: "math",
          subjectName: "Mathematics",
          classAssessments: [{ mark: 20, maxMark: 20 }], // 100% -> 30
          examAssessments: [{ mark: 80, maxMark: 100 }], // 80% -> 56 => 86
        },
        {
          studentId: "s2",
          subjectId: "math",
          subjectName: "Mathematics",
          classAssessments: [{ mark: 20, maxMark: 20 }],
          examAssessments: [{ mark: 80, maxMark: 100 }], // tie with s1 => 86
        },
        {
          studentId: "s3",
          subjectId: "math",
          subjectName: "Mathematics",
          classAssessments: [{ mark: 10, maxMark: 20 }], // 50% -> 15
          examAssessments: [{ mark: 50, maxMark: 100 }], // 50% -> 35 => 50
        },
      ],
    });

    const r1 = results.find((r) => r.studentId === "s1")!;
    const r2 = results.find((r) => r.studentId === "s2")!;
    const r3 = results.find((r) => r.studentId === "s3")!;

    assert.equal(r1.overallAveragePct, 86);
    assert.equal(r1.overallGrade, "1");
    assert.equal(r1.positionInClass, 1);
    assert.equal(r2.positionInClass, 1); // tie
    assert.equal(r3.positionInClass, 3); // skips 2nd on tie
    assert.equal(r1.subjectBreakdown[0].subjectHighest, 86);
    assert.equal(r1.subjectBreakdown[0].subjectLowest, 50);
  });
});

describe("Revenue split calculation", () => {
  it("splits 150 GHS (15000 pesewas) 55/45 accurately", () => {
    const split = computeRevenueSplit(15000, 55);
    assert.equal(split.platformSharePesewas, 8250);
    assert.equal(split.schoolSharePesewas, 6750);
    assert.equal(split.platformSharePesewas + split.schoolSharePesewas, 15000);
  });
});

describe("Timetable clash detection", () => {
  const existing = [
    {
      id: "slot-1",
      classId: "class-a",
      teacherId: "teacher-1",
      dayOfWeek: 1,
      startTime: "08:00",
      endTime: "09:00",
    },
  ];

  it("detects class overlap", () => {
    const res = detectTimetableClash(existing, {
      classId: "class-a",
      teacherId: "teacher-2",
      dayOfWeek: 1,
      startTime: "08:30",
      endTime: "09:30",
    });
    assert.equal(res.clash, true);
  });

  it("detects teacher overlap across different classes", () => {
    const res = detectTimetableClash(existing, {
      classId: "class-b",
      teacherId: "teacher-1",
      dayOfWeek: 1,
      startTime: "08:30",
      endTime: "09:30",
    });
    assert.equal(res.clash, true);
  });

  it("allows adjacent non-overlapping slot", () => {
    const res = detectTimetableClash(existing, {
      classId: "class-a",
      teacherId: "teacher-1",
      dayOfWeek: 1,
      startTime: "09:00",
      endTime: "10:00",
    });
    assert.equal(res.clash, false);
  });
});
