import assert from "node:assert/strict";
import { describe, it } from "node:test";
import * as OTPAuth from "otpauth";
import {
  generateTotpSecret,
  generateTotpQrDataUrl,
  verifyTotpCode,
} from "./totp.ts";
import {
  getSchoolPortalHome,
  hasAdminRole,
  hasSchoolRole,
  isIpAllowed,
} from "./rbac.ts";

describe("TOTP 2FA helpers", () => {
  it("generates a valid secret, QR data URL, and verifies current code", async () => {
    const { secretBase32, otpauthUri } = generateTotpSecret("owner@example.com");
    assert.ok(secretBase32.length >= 16);
    assert.ok(otpauthUri.startsWith("otpauth://totp/"));

    const qr = await generateTotpQrDataUrl(otpauthUri);
    assert.ok(qr.startsWith("data:image/png;base64,"));

    const totp = new OTPAuth.TOTP({
      algorithm: "SHA1",
      digits: 6,
      period: 30,
      secret: OTPAuth.Secret.fromBase32(secretBase32),
    });
    const code = totp.generate();

    assert.equal(verifyTotpCode(secretBase32, code), true);
    assert.equal(verifyTotpCode(secretBase32, "000000"), false);
    assert.equal(verifyTotpCode(secretBase32, "abc"), false);
  });
});

describe("RBAC and IP allowlist helpers", () => {
  it("checks admin roles", () => {
    assert.equal(hasAdminRole("owner", ["owner"]), true);
    assert.equal(hasAdminRole("support", ["owner", "finance"]), false);
    assert.equal(hasAdminRole(undefined, ["owner"]), false);
  });

  it("checks school roles and portal home routes", () => {
    assert.equal(hasSchoolRole("teacher", ["teacher", "class_teacher"]), true);
    assert.equal(hasSchoolRole("student", ["teacher"]), false);
    assert.equal(getSchoolPortalHome("school_admin"), "/admin");
    assert.equal(getSchoolPortalHome("class_teacher"), "/teacher");
    assert.equal(getSchoolPortalHome("parent"), "/parent");
    assert.equal(getSchoolPortalHome("student"), "/student");
  });

  it("enforces optional IP allowlist", () => {
    assert.equal(isIpAllowed("1.2.3.4", null), true);
    assert.equal(isIpAllowed("1.2.3.4", []), true);
    assert.equal(isIpAllowed("1.2.3.4", ["1.2.3.4"]), true);
    assert.equal(isIpAllowed("5.6.7.8", ["1.2.3.4"]), false);
    assert.equal(isIpAllowed(null, ["1.2.3.4"]), false);
  });
});
