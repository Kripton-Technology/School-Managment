import { randomInt } from "node:crypto";
import bcrypt from "bcryptjs";
import { eq, inArray } from "drizzle-orm";
import * as XLSX from "xlsx";
import { z } from "zod";
import type { SchoolDb } from "../db/client";
import * as schoolSchema from "../db/schema/school";
import { getSmsProvider } from "../providers/notifications";

export const MAX_IMPORT_BYTES = 5 * 1024 * 1024; // 5 MB
export const MAX_IMPORT_ROWS = 5000;
export const IMPORT_CHUNK_SIZE = 200;

export const TEMPLATE_HEADERS = [
  "Student number",
  "First name",
  "Last name",
  "Other names",
  "Gender",
  "Date of birth",
  "Class",
  "Guardian name",
  "Guardian phone",
  "Guardian email",
  "Admission date",
] as const;

export function normalizeGhanaPhone(raw: string): string | null {
  const digits = raw.replace(/[\s\-().+]/g, "");
  if (/^0[235]\d{8}$/.test(digits)) {
    return `+233${digits.slice(1)}`;
  }
  if (/^233[235]\d{8}$/.test(digits)) {
    return `+${digits}`;
  }
  return null;
}

export function cleanName(raw: string): { value: string; wasCleaned: boolean } {
  const trimmed = raw.trim().replace(/\s+/g, " ");
  if (!trimmed) return { value: "", wasCleaned: false };
  const formatted = trimmed
    .split(" ")
    .map((part) =>
      part.length > 0
        ? part[0].toUpperCase() + part.slice(1).toLowerCase()
        : ""
    )
    .join(" ");
  return {
    value: formatted,
    wasCleaned: formatted !== raw,
  };
}

export function parseImportDate(raw: string): string | null {
  const s = raw.trim();
  if (!s) return null;

  // DD/MM/YYYY
  const dmy = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(s);
  if (dmy) {
    const day = Number(dmy[1]);
    const month = Number(dmy[2]);
    const year = Number(dmy[3]);
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31 && year >= 1900) {
      return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    }
    return null;
  }

  // YYYY-MM-DD
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
    return s;
  }

  return null;
}

export function generateRandomPin(): string {
  return String(randomInt(100000, 999999));
}

export function generateStudentImportTemplateBuffer(): Buffer {
  const wb = XLSX.utils.book_new();
  const sampleRow = [
    "SCH-2026-001",
    "Ama",
    "Mensah",
    "",
    "Female",
    "14/05/2012",
    "JHS 1 A",
    "Kwame Mensah",
    "0241234567",
    "parent@example.com",
    "01/09/2026",
  ];
  const ws = XLSX.utils.aoa_to_sheet([[...TEMPLATE_HEADERS], sampleRow]);
  XLSX.utils.book_append_sheet(wb, ws, "Students");
  return Buffer.from(XLSX.write(wb, { type: "buffer", bookType: "xlsx" }));
}

export interface ValidatedStudentRow {
  rowNumber: number;
  studentNumber: string;
  firstName: string;
  lastName: string;
  otherNames: string | null;
  gender: "male" | "female";
  dateOfBirth: string | null;
  classId: string;
  className: string;
  guardianName: string;
  guardianPhone: string;
  guardianEmail: string | null;
  admissionDate: string | null;
  action: "create" | "update";
}

export interface ProblemStudentRow {
  rowNumber: number;
  studentNumber: string;
  message: string;
  rawRow: Record<string, string>;
}

export interface StudentImportPreview {
  totalRows: number;
  readyRows: ValidatedStudentRow[];
  updateRows: ValidatedStudentRow[];
  problemRows: ProblemStudentRow[];
  cleanedNamesCount: number;
}

const optionalEmailSchema = z.string().email().or(z.literal(""));

export function parseAndValidateStudentFile(params: {
  buffer: Buffer;
  classes: Array<{ id: string; name: string }>;
  existingStudentNumbers: Set<string>;
  duplicateMode: "skip" | "update";
}): StudentImportPreview {
  const wb = XLSX.read(params.buffer, { type: "buffer" });
  const sheetName = wb.SheetNames[0];
  if (!sheetName) {
    throw new Error("The uploaded file has no sheets.");
  }

  const sheet = wb.Sheets[sheetName];
  const rawObjects = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
    defval: "",
    raw: false,
  });

  if (rawObjects.length > MAX_IMPORT_ROWS) {
    throw new Error(
      `File has ${rawObjects.length} rows. Maximum allowed is ${MAX_IMPORT_ROWS} rows.`
    );
  }

  const classMap = new Map<string, { id: string; name: string }>();
  for (const c of params.classes) {
    classMap.set(c.name.trim().toLowerCase(), c);
  }

  const seenInFile = new Set<string>();
  const readyRows: ValidatedStudentRow[] = [];
  const updateRows: ValidatedStudentRow[] = [];
  const problemRows: ProblemStudentRow[] = [];
  let cleanedNamesCount = 0;

  rawObjects.forEach((rawObj, index) => {
    const rowNumber = index + 2; // 1-indexed header + row
    const getCol = (name: string) => String(rawObj[name] ?? "").trim();

    const rawRecord: Record<string, string> = {};
    for (const h of TEMPLATE_HEADERS) {
      rawRecord[h] = getCol(h);
    }

    let studentNumber = getCol("Student number");
    if (!studentNumber) {
      studentNumber = `STU-${Date.now().toString(36).toUpperCase()}-${rowNumber}`;
    }

    const firstClean = cleanName(getCol("First name"));
    const lastClean = cleanName(getCol("Last name"));
    const otherClean = cleanName(getCol("Other names"));
    const guardianClean = cleanName(getCol("Guardian name"));

    if (
      firstClean.wasCleaned ||
      lastClean.wasCleaned ||
      guardianClean.wasCleaned
    ) {
      cleanedNamesCount += 1;
    }

    const fail = (message: string) => {
      problemRows.push({
        rowNumber,
        studentNumber,
        message: `Row ${rowNumber}: ${message}`,
        rawRow: rawRecord,
      });
    };

    if (!firstClean.value || !lastClean.value) {
      return fail("first name and last name are required");
    }

    const genderRaw = getCol("Gender").toLowerCase();
    if (genderRaw !== "male" && genderRaw !== "female") {
      return fail(`gender "${getCol("Gender")}" must be Male or Female`);
    }

    const classRaw = getCol("Class");
    const matchedClass = classMap.get(classRaw.toLowerCase());
    if (!matchedClass) {
      return fail(`class "${classRaw || "(blank)"}" does not exist`);
    }

    if (!guardianClean.value) {
      return fail("guardian name is required");
    }

    const normalizedPhone = normalizeGhanaPhone(getCol("Guardian phone"));
    if (!normalizedPhone) {
      return fail(`guardian phone "${getCol("Guardian phone")}" is invalid`);
    }

    const guardianEmail = getCol("Guardian email").toLowerCase();
    if (guardianEmail && !optionalEmailSchema.safeParse(guardianEmail).success) {
      return fail(`guardian email "${guardianEmail}" is invalid`);
    }

    const rawDob = getCol("Date of birth");
    const dateOfBirth = rawDob ? parseImportDate(rawDob) : null;
    if (rawDob && !dateOfBirth) {
      return fail(`date of birth "${rawDob}" must be DD/MM/YYYY`);
    }

    const rawAdm = getCol("Admission date");
    const admissionDate = rawAdm ? parseImportDate(rawAdm) : null;
    if (rawAdm && !admissionDate) {
      return fail(`admission date "${rawAdm}" must be DD/MM/YYYY`);
    }

    const normalizedStudentNum = studentNumber.toUpperCase();
    if (seenInFile.has(normalizedStudentNum)) {
      return fail(`duplicate student number "${studentNumber}" inside file`);
    }
    seenInFile.add(normalizedStudentNum);

    const existsInDb = params.existingStudentNumbers.has(normalizedStudentNum);
    if (existsInDb && params.duplicateMode === "skip") {
      return fail(`student number "${studentNumber}" already exists`);
    }

    const validated: ValidatedStudentRow = {
      rowNumber,
      studentNumber,
      firstName: firstClean.value,
      lastName: lastClean.value,
      otherNames: otherClean.value || null,
      gender: genderRaw,
      dateOfBirth,
      classId: matchedClass.id,
      className: matchedClass.name,
      guardianName: guardianClean.value,
      guardianPhone: normalizedPhone,
      guardianEmail: guardianEmail || null,
      admissionDate,
      action: existsInDb ? "update" : "create",
    };

    if (existsInDb) {
      updateRows.push(validated);
    } else {
      readyRows.push(validated);
    }
  });

  return {
    totalRows: rawObjects.length,
    readyRows,
    updateRows,
    problemRows,
    cleanedNamesCount,
  };
}

export function generateProblemRowsCsv(
  problemRows: ProblemStudentRow[]
): string {
  const rows = problemRows.map((p) => ({
    "Row number": p.rowNumber,
    Error: p.message,
    ...p.rawRow,
  }));
  const ws = XLSX.utils.json_to_sheet(rows);
  return XLSX.utils.sheet_to_csv(ws);
}

export async function processStudentImportChunk(params: {
  db: SchoolDb;
  jobId: string;
  rows: ValidatedStudentRow[];
}): Promise<{
  createdIds: string[];
  updatedCount: number;
  pinEntries: schoolSchema.PinSheetEntry[];
}> {
  const createdIds: string[] = [];
  let updatedCount = 0;
  const pinEntries: schoolSchema.PinSheetEntry[] = [];
  const smsProvider = getSmsProvider();

  // Pre-load existing parents for phones in this chunk
  const phones = Array.from(new Set(params.rows.map((r) => r.guardianPhone)));
  const existingParents =
    phones.length > 0
      ? await params.db
          .select()
          .from(schoolSchema.users)
          .where(inArray(schoolSchema.users.phone, phones))
      : [];
  const parentByPhone = new Map(
    existingParents.map((p) => [p.phone || "", p.id])
  );

  for (const row of params.rows) {
    // Ensure parent account exists (siblings share one parent login by phone)
    let parentId = parentByPhone.get(row.guardianPhone);
    if (!parentId) {
      const tempPass = `P${randomInt(100000, 999999)}`;
      const passHash = await bcrypt.hash(tempPass, 10);
      const [createdParent] = await params.db
        .insert(schoolSchema.users)
        .values({
          name: row.guardianName,
          phone: row.guardianPhone,
          email: row.guardianEmail,
          passwordHash: passHash,
          role: "parent",
          isActive: true,
          mustChangePassword: true,
        })
        .onConflictDoNothing()
        .returning({ id: schoolSchema.users.id });

      if (createdParent) {
        parentId = createdParent.id;
        parentByPhone.set(row.guardianPhone, parentId);
        await smsProvider.send({
          to: row.guardianPhone,
          message: `Parent portal account ready. Login with ${row.guardianPhone} and temporary password ${tempPass}.`,
        });
      }
    }

    if (row.action === "update") {
      const [updated] = await params.db
        .update(schoolSchema.students)
        .set({
          firstName: row.firstName,
          lastName: row.lastName,
          otherNames: row.otherNames,
          gender: row.gender,
          dateOfBirth: row.dateOfBirth,
          classId: row.classId,
          admissionDate: row.admissionDate,
          updatedAt: new Date(),
        })
        .where(eq(schoolSchema.students.studentNumber, row.studentNumber))
        .returning({ id: schoolSchema.students.id });

      if (updated && parentId) {
        updatedCount += 1;
        await params.db
          .insert(schoolSchema.parentStudents)
          .values({ parentUserId: parentId, studentId: updated.id })
          .onConflictDoNothing();
      }
    } else {
      const pin = generateRandomPin();
      const pinHash = await bcrypt.hash(pin, 10);
      const [createdStudent] = await params.db
        .insert(schoolSchema.students)
        .values({
          studentNumber: row.studentNumber,
          firstName: row.firstName,
          lastName: row.lastName,
          otherNames: row.otherNames,
          gender: row.gender,
          dateOfBirth: row.dateOfBirth,
          classId: row.classId,
          pinHash,
          isActive: true,
          mustChangePin: false,
          admissionDate: row.admissionDate,
          status: "active",
        })
        .returning({ id: schoolSchema.students.id });

      if (createdStudent) {
        createdIds.push(createdStudent.id);
        pinEntries.push({
          studentNumber: row.studentNumber,
          studentName: `${row.firstName} ${row.lastName}`,
          className: row.className,
          pin,
        });
        if (parentId) {
          await params.db
            .insert(schoolSchema.parentStudents)
            .values({ parentUserId: parentId, studentId: createdStudent.id })
            .onConflictDoNothing();
        }
      }
    }
  }

  return { createdIds, updatedCount, pinEntries };
}
