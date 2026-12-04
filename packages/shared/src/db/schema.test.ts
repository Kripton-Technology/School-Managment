import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { getTableName } from "drizzle-orm";
import * as adminSchema from "./schema/admin.ts";
import * as schoolSchema from "./schema/school.ts";
import { DEFAULT_GHANA_BASIC_GRADING } from "./seed.ts";

describe("Drizzle schemas", () => {
  it("exports all required admin registry tables", () => {
    assert.equal(getTableName(adminSchema.schools), "schools");
    assert.equal(getTableName(adminSchema.adminUsers), "admin_users");
    assert.equal(getTableName(adminSchema.feeConfigVersions), "fee_config_versions");
    assert.equal(getTableName(adminSchema.adminAuditLogs), "admin_audit_logs");
    assert.equal(getTableName(adminSchema.adminRateLimits), "admin_rate_limits");
  });

  it("exports all required school tables", () => {
    assert.equal(getTableName(schoolSchema.schoolProfile), "school_profile");
    assert.equal(getTableName(schoolSchema.schoolProfileVersions), "school_profile_versions");
    assert.equal(getTableName(schoolSchema.users), "users");
    assert.equal(getTableName(schoolSchema.academicYears), "academic_years");
    assert.equal(getTableName(schoolSchema.terms), "terms");
    assert.equal(getTableName(schoolSchema.classes), "classes");
    assert.equal(getTableName(schoolSchema.subjects), "subjects");
    assert.equal(getTableName(schoolSchema.classSubjects), "class_subjects");
    assert.equal(getTableName(schoolSchema.students), "students");
    assert.equal(getTableName(schoolSchema.parentStudents), "parent_students");
    assert.equal(getTableName(schoolSchema.gradingScales), "grading_scales");
    assert.equal(getTableName(schoolSchema.schoolSettings), "school_settings");
    assert.equal(getTableName(schoolSchema.auditLogs), "audit_logs");
  });

  it("has valid default Ghana Basic grading scale covering 0-100", () => {
    assert.equal(DEFAULT_GHANA_BASIC_GRADING[0].maxScore, 100);
    assert.equal(
      DEFAULT_GHANA_BASIC_GRADING[DEFAULT_GHANA_BASIC_GRADING.length - 1].minScore,
      0
    );
  });
});
