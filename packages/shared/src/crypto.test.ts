import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { decryptSecret, encryptSecret } from "./crypto.ts";

describe("AES-256-GCM secret encryption", () => {
  const key = "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef";

  it("round-trips a connection string", () => {
    const conn = "postgresql://user:pass@ep-cool-123.neon.tech/neondb?sslmode=require";
    const encrypted = encryptSecret(conn, key);
    assert.notEqual(encrypted, conn);
    assert.equal(encrypted.split(":").length, 3);
    assert.equal(decryptSecret(encrypted, key), conn);
  });

  it("produces different ciphertexts for the same plaintext (random IV)", () => {
    const plain = "totp-secret-value";
    const a = encryptSecret(plain, key);
    const b = encryptSecret(plain, key);
    assert.notEqual(a, b);
    assert.equal(decryptSecret(a, key), plain);
    assert.equal(decryptSecret(b, key), plain);
  });

  it("rejects tampered ciphertext", () => {
    const encrypted = encryptSecret("sensitive", key);
    const parts = encrypted.split(":");
    parts[2] = Buffer.from("tampered").toString("base64");
    assert.throws(() => decryptSecret(parts.join(":"), key));
  });

  it("rejects short encryption keys", () => {
    assert.throws(() => encryptSecret("hello", "too-short"));
  });
});
