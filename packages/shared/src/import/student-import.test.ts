import assert from "node:assert/strict";
import { describe, it } from "node:test";
import * as XLSX from "xlsx";
import {
  cleanName,
  generateProblemRowsCsv,
  generateStudentImportTemplateBuffer,
  normalizeGhanaPhone,
  parseAndValidateStudentFile,
  TEMPLATE_HEADERS,
} from "./student-import.ts";

describe("Ghana phone normalization and name cleanup", () => {
  it("normalizes 024 and +233 24 formats identically", () => {
    assert.equal(normalizeGhanaPhone("0241234567"), "+233241234567");
    assert.equal(normalizeGhanaPhone("+233 24 123 4567"), "+233241234567");
    assert.equal(normalizeGhanaPhone("233241234567"), "+233241234567");
    assert.equal(normalizeGhanaPhone("055-987-6543"), "+233559876543");
    assert.equal(normalizeGhanaPhone("12345"), null);
    assert.equal(normalizeGhanaPhone("0991234567"), null);
  });

  it("cleans messy capitalization and spacing", () => {
    assert.deepEqual(cleanName("  kwame   MENSAH "), {
      value: "Kwame Mensah",
      wasCleaned: true,
    });
    assert.deepEqual(cleanName("Ama"), {
      value: "Ama",
      wasCleaned: false,
    });
  });
});

describe("Bulk student import (3,000-row validation)", () => {
  it("validates 3,000 rows with duplicates, bad phones, and missing classes", () => {
    const classes = [
      { id: "c1", name: "JHS 1 A" },
      { id: "c2", name: "JHS 2 A" },
    ];
    const existing = new Set(["STU-0001"]);

    const rows: unknown[][] = [[...TEMPLATE_HEADERS]];
    for (let i = 1; i <= 3000; i++) {
      let stuNum = `STU-${String(i).padStart(4, "0")}`;
      let cls = i % 2 === 0 ? "JHS 1 A" : "JHS 2 A";
      let phone = `024${String(1000000 + i).slice(0, 7)}`;

      if (i === 42) cls = "JHS 4 A"; // missing class
      if (i === 100) phone = "bad-phone"; // bad phone
      if (i === 200) stuNum = "STU-0002"; // duplicate inside file

      rows.push([
        stuNum,
        "Kwame",
        "Boateng",
        "",
        "Male",
        "12/04/2012",
        cls,
        "Abena Boateng",
        phone,
        "",
        "01/09/2026",
      ]);
    }

    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.aoa_to_sheet(rows);
    XLSX.utils.book_append_sheet(wb, ws, "Students");
    const buffer = Buffer.from(
      XLSX.write(wb, { type: "buffer", bookType: "xlsx" })
    );

    const preview = parseAndValidateStudentFile({
      buffer,
      classes,
      existingStudentNumbers: existing,
      duplicateMode: "update",
    });

    assert.equal(preview.totalRows, 3000);
    assert.equal(preview.updateRows.length, 1); // STU-0001
    assert.equal(preview.problemRows.length, 3); // row 42, 100, 200
    assert.equal(preview.readyRows.length, 2996);

    const csv = generateProblemRowsCsv(preview.problemRows);
    assert.ok(csv.includes("JHS 4 A"));
  });

  it("generates a valid downloadable Excel template", () => {
    const buf = generateStudentImportTemplateBuffer();
    assert.ok(buf.byteLength > 500);
  });
});
