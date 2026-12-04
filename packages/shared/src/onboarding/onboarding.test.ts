import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  evaluateLaunchChecklist,
  GHANA_SHS_GRADING,
  schoolMoneySchema,
  signInternalPayload,
  verifyInternalSignature,
} from "./index.ts";

describe("Onboarding validators and launch checklist", () => {
  it("validates revenue split must total 100%", () => {
    const valid = schoolMoneySchema.safeParse({
      collectionMode: "platform",
      resultFeeGhs: 150,
      platformSharePct: 55,
      schoolSharePct: 45,
    });
    assert.equal(valid.success, true);

    const invalid = schoolMoneySchema.safeParse({
      collectionMode: "platform",
      resultFeeGhs: 150,
      platformSharePct: 60,
      schoolSharePct: 30,
    });
    assert.equal(invalid.success, false);
  });

  it("blocks Go live until all required checklist items are complete", () => {
    const incomplete = evaluateLaunchChecklist({
      hasName: true,
      hasDatabaseConnection: true,
      hasPrimaryColor: true,
      hasLogo: false,
      hasMoneyConfig: true,
      hasSchoolAdmin: false,
      hasDeploymentUrl: false,
    });
    assert.equal(incomplete.readyToLaunch, false);

    const ready = evaluateLaunchChecklist({
      hasName: true,
      hasDatabaseConnection: true,
      hasPrimaryColor: true,
      hasLogo: false, // optional
      hasMoneyConfig: true,
      hasSchoolAdmin: true,
      hasDeploymentUrl: false, // optional
    });
    assert.equal(ready.readyToLaunch, true);
  });

  it("has valid Ghana SHS grading scale covering 0-100", () => {
    assert.equal(GHANA_SHS_GRADING[0].maxScore, 100);
    assert.equal(
      GHANA_SHS_GRADING[GHANA_SHS_GRADING.length - 1].minScore,
      0
    );
  });

  it("signs and verifies internal API payloads", () => {
    const secret = "super-secret-hmac-key";
    const payload = JSON.stringify({ tag: "school-profile" });
    const sig = signInternalPayload(payload, secret);
    assert.equal(verifyInternalSignature(payload, sig, secret), true);
    assert.equal(verifyInternalSignature(payload, "bad-sig", secret), false);
  });
});
