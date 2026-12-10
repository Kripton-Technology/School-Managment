import {
  boolean,
  date,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

export const schoolUserRoleEnum = pgEnum("school_user_role", [
  "school_admin",
  "head_teacher",
  "teacher",
  "class_teacher",
  "accountant",
  "parent",
]);

export const genderEnum = pgEnum("gender", ["male", "female"]);

export const studentStatusEnum = pgEnum("student_status", [
  "active",
  "transferred",
  "graduated",
]);

export interface GalleryImageItem {
  key: string;
  url: string;
  caption?: string;
  alt: string;
}

export interface GradingRule {
  minScore: number;
  maxScore: number;
  grade: string;
  remark: string;
}

export const schoolProfile = pgTable("school_profile", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull(),
  shortName: text("short_name").notNull(),
  slogan: text("slogan"),
  schoolType: text("school_type").notNull().default("Basic"),
  address: text("address"),
  town: text("town"),
  region: text("region"),
  phone: text("phone"),
  email: text("email"),
  website: text("website"),
  primaryColor: text("primary_color").notNull().default("#0A2B3D"),
  accentColor: text("accent_color").notNull().default("#E8A838"),
  logoUrl: text("logo_url"),
  bannerUrl: text("banner_url"),
  welcomeMessage: text("welcome_message"),
  aboutText: text("about_text"),
  visionText: text("vision_text"),
  showAdmissions: boolean("show_admissions").notNull().default(false),
  showGallery: boolean("show_gallery").notNull().default(true),
  galleryImages: jsonb("gallery_images")
    .$type<GalleryImageItem[]>()
    .notNull()
    .default([]),
  collectionMode: text("collection_mode").notNull().default("platform"),
  resultFeePesewas: integer("result_fee_pesewas").notNull().default(15000),
  platformSharePct: integer("platform_share_pct").notNull().default(55),
  schoolSharePct: integer("school_share_pct").notNull().default(45),
  currency: text("currency").notNull().default("GHS"),
  status: text("status").notNull().default("setting_up"),
  version: integer("version").notNull().default(1),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const schoolProfileVersions = pgTable(
  "school_profile_versions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    profileId: uuid("profile_id")
      .notNull()
      .references(() => schoolProfile.id, { onDelete: "cascade" }),
    version: integer("version").notNull(),
    snapshot: jsonb("snapshot").$type<Record<string, unknown>>().notNull(),
    changedBy: text("changed_by"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [index("profile_versions_profile_idx").on(table.profileId)]
);

export const users = pgTable(
  "users",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    email: text("email"),
    phone: text("phone"),
    name: text("name").notNull(),
    passwordHash: text("password_hash").notNull(),
    role: schoolUserRoleEnum("role").notNull(),
    isActive: boolean("is_active").notNull().default(true),
    mustChangePassword: boolean("must_change_password").notNull().default(true),
    sessionVersion: integer("session_version").notNull().default(1),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("users_email_idx").on(table.email),
    uniqueIndex("users_phone_idx").on(table.phone),
    index("users_role_idx").on(table.role),
  ]
);

export const academicYears = pgTable("academic_years", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull(),
  isCurrent: boolean("is_current").notNull().default(false),
  startDate: date("start_date"),
  endDate: date("end_date"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const terms = pgTable(
  "terms",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    academicYearId: uuid("academic_year_id")
      .notNull()
      .references(() => academicYears.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    termNumber: integer("term_number").notNull(),
    isCurrent: boolean("is_current").notNull().default(false),
    startDate: date("start_date"),
    endDate: date("end_date"),
    reopeningDate: date("reopening_date"),
    resultsPublished: boolean("results_published").notNull().default(false),
    accessOpen: boolean("access_open").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [index("terms_year_idx").on(table.academicYearId)]
);

export const classes = pgTable(
  "classes",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    name: text("name").notNull(),
    stream: text("stream"),
    level: text("level"),
    classTeacherId: uuid("class_teacher_id").references(() => users.id, {
      onDelete: "set null",
    }),
    resultsPublished: boolean("results_published").notNull().default(false),
    accessOpen: boolean("access_open").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [uniqueIndex("classes_name_idx").on(table.name)]
);

export const subjects = pgTable(
  "subjects",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    name: text("name").notNull(),
    code: text("code"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [uniqueIndex("subjects_name_idx").on(table.name)]
);

export const classSubjects = pgTable(
  "class_subjects",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    classId: uuid("class_id")
      .notNull()
      .references(() => classes.id, { onDelete: "cascade" }),
    subjectId: uuid("subject_id")
      .notNull()
      .references(() => subjects.id, { onDelete: "cascade" }),
    teacherId: uuid("teacher_id").references(() => users.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("class_subjects_unique_idx").on(table.classId, table.subjectId),
    index("class_subjects_teacher_idx").on(table.teacherId),
  ]
);

export const students = pgTable(
  "students",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    studentNumber: text("student_number").notNull(),
    firstName: text("first_name").notNull(),
    lastName: text("last_name").notNull(),
    otherNames: text("other_names"),
    gender: genderEnum("gender").notNull(),
    dateOfBirth: date("date_of_birth"),
    classId: uuid("class_id").references(() => classes.id, {
      onDelete: "set null",
    }),
    photoUrl: text("photo_url"),
    pinHash: text("pin_hash").notNull(),
    pinUsed: boolean("pin_used").notNull().default(false),
    lastLoginAt: timestamp("last_login_at", { withTimezone: true }),
    isActive: boolean("is_active").notNull().default(true),
    mustChangePin: boolean("must_change_pin").notNull().default(true),
    sessionVersion: integer("session_version").notNull().default(1),
    admissionDate: date("admission_date"),
    status: studentStatusEnum("status").notNull().default("active"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("students_number_idx").on(table.studentNumber),
    index("students_class_idx").on(table.classId),
  ]
);

export const parentStudents = pgTable(
  "parent_students",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    parentUserId: uuid("parent_user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    studentId: uuid("student_id")
      .notNull()
      .references(() => students.id, { onDelete: "cascade" }),
    relationship: text("relationship").default("guardian"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("parent_students_unique_idx").on(
      table.parentUserId,
      table.studentId
    ),
    index("parent_students_student_idx").on(table.studentId),
  ]
);

export const gradingScales = pgTable("grading_scales", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull(),
  isDefault: boolean("is_default").notNull().default(false),
  rules: jsonb("rules").$type<GradingRule[]>().notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const schoolSettings = pgTable("school_settings", {
  id: uuid("id").defaultRandom().primaryKey(),
  classScoreWeight: integer("class_score_weight").notNull().default(30),
  examScoreWeight: integer("exam_score_weight").notNull().default(70),
  showClassTests: boolean("show_class_tests").notNull().default(true),
  showClassAverage: boolean("show_class_average").notNull().default(true),
  showPositionTrend: boolean("show_position_trend").notNull().default(true),
  scoreEditWindowHours: integer("score_edit_window_hours")
    .notNull()
    .default(48),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const schoolRateLimits = pgTable("school_rate_limits", {
  key: text("key").primaryKey(),
  count: integer("count").notNull().default(0),
  resetAt: timestamp("reset_at", { withTimezone: true }).notNull(),
});

export const auditLogs = pgTable(
  "audit_logs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    actorId: uuid("actor_id"),
    actorRole: text("actor_role").notNull(),
    action: text("action").notNull(),
    targetType: text("target_type").notNull(),
    targetId: text("target_id"),
    reason: text("reason"),
    details: jsonb("details").$type<Record<string, unknown>>(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("audit_logs_actor_idx").on(table.actorId),
    index("audit_logs_created_idx").on(table.createdAt),
  ]
);

export interface PinSheetEntry {
  studentNumber: string;
  studentName: string;
  className: string;
  pin: string;
}

export const importJobs = pgTable(
  "import_jobs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    uploadedByUserId: uuid("uploaded_by_user_id"),
    uploadedByName: text("uploaded_by_name").notNull(),
    fileName: text("file_name").notNull(),
    duplicateMode: text("duplicate_mode").notNull().default("skip"),
    totalRows: integer("total_rows").notNull().default(0),
    processedRows: integer("processed_rows").notNull().default(0),
    createdCount: integer("created_count").notNull().default(0),
    updatedCount: integer("updated_count").notNull().default(0),
    errorCount: integer("error_count").notNull().default(0),
    status: text("status").notNull().default("preview"),
    createdStudentIds: jsonb("created_student_ids")
      .$type<string[]>()
      .notNull()
      .default([]),
    pinSheetData: jsonb("pin_sheet_data").$type<PinSheetEntry[] | null>(),
    rollbackExpiresAt: timestamp("rollback_expires_at", { withTimezone: true }),
    rolledBackAt: timestamp("rolled_back_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    completedAt: timestamp("completed_at", { withTimezone: true }),
  },
  (table) => [index("import_jobs_created_idx").on(table.createdAt)]
);

export const importErrors = pgTable(
  "import_errors",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    jobId: uuid("job_id")
      .notNull()
      .references(() => importJobs.id, { onDelete: "cascade" }),
    rowNumber: integer("row_number").notNull(),
    studentNumber: text("student_number"),
    message: text("message").notNull(),
    rawRow: jsonb("raw_row").$type<Record<string, unknown>>(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [index("import_errors_job_idx").on(table.jobId)]
);

// Stage 7: Assessments, Scores, Attendance, Homework
export const assessmentTypeEnum = pgEnum("assessment_type", [
  "class_test",
  "classwork",
  "homework",
  "quiz",
  "exam",
]);

export const attendanceStatusEnum = pgEnum("attendance_status", [
  "present",
  "absent",
  "late",
  "excused",
]);

export const assessments = pgTable(
  "assessments",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    classId: uuid("class_id")
      .notNull()
      .references(() => classes.id, { onDelete: "cascade" }),
    subjectId: uuid("subject_id")
      .notNull()
      .references(() => subjects.id, { onDelete: "cascade" }),
    termId: uuid("term_id")
      .notNull()
      .references(() => terms.id, { onDelete: "cascade" }),
    teacherId: uuid("teacher_id").references(() => users.id, {
      onDelete: "set null",
    }),
    type: assessmentTypeEnum("type").notNull(),
    title: text("title").notNull(),
    date: date("date").notNull(),
    maxMark: integer("max_mark").notNull().default(20),
    weight: integer("weight").notNull().default(100),
    isVisible: boolean("is_visible").notNull().default(true),
    submittedForReview: boolean("submitted_for_review").notNull().default(false),
    classTeacherApproved: boolean("class_teacher_approved")
      .notNull()
      .default(false),
    homeworkId: uuid("homework_id"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("assessments_class_subject_term_idx").on(
      table.classId,
      table.subjectId,
      table.termId
    ),
  ]
);

export const scores = pgTable(
  "scores",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    assessmentId: uuid("assessment_id")
      .notNull()
      .references(() => assessments.id, { onDelete: "cascade" }),
    studentId: uuid("student_id")
      .notNull()
      .references(() => students.id, { onDelete: "cascade" }),
    mark: integer("mark").notNull(),
    enteredByUserId: uuid("entered_by_user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    enteredAt: timestamp("entered_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("scores_assessment_student_idx").on(
      table.assessmentId,
      table.studentId
    ),
    index("scores_student_idx").on(table.studentId),
  ]
);

export const scoreEditHistory = pgTable(
  "score_edit_history",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    scoreId: uuid("score_id")
      .notNull()
      .references(() => scores.id, { onDelete: "cascade" }),
    previousMark: integer("previous_mark").notNull(),
    newMark: integer("new_mark").notNull(),
    editedByUserId: uuid("edited_by_user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    reason: text("reason"),
    editedAt: timestamp("edited_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [index("score_edit_history_score_idx").on(table.scoreId)]
);

export const runningSummaries = pgTable(
  "running_summaries",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    studentId: uuid("student_id")
      .notNull()
      .references(() => students.id, { onDelete: "cascade" }),
    termId: uuid("term_id")
      .notNull()
      .references(() => terms.id, { onDelete: "cascade" }),
    subjectId: uuid("subject_id").references(() => subjects.id, {
      onDelete: "cascade",
    }),
    averagePct: integer("average_pct").notNull().default(0),
    assessmentCount: integer("assessment_count").notNull().default(0),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("running_summaries_unique_idx").on(
      table.studentId,
      table.termId,
      table.subjectId
    ),
  ]
);

export const attendanceRecords = pgTable(
  "attendance_records",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    studentId: uuid("student_id")
      .notNull()
      .references(() => students.id, { onDelete: "cascade" }),
    classId: uuid("class_id")
      .notNull()
      .references(() => classes.id, { onDelete: "cascade" }),
    termId: uuid("term_id")
      .notNull()
      .references(() => terms.id, { onDelete: "cascade" }),
    date: date("date").notNull(),
    status: attendanceStatusEnum("status").notNull().default("present"),
    markedByUserId: uuid("marked_by_user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("attendance_student_date_idx").on(table.studentId, table.date),
    index("attendance_class_date_idx").on(table.classId, table.date),
  ]
);

export const homeworkAssignments = pgTable(
  "homework_assignments",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    classId: uuid("class_id")
      .notNull()
      .references(() => classes.id, { onDelete: "cascade" }),
    subjectId: uuid("subject_id")
      .notNull()
      .references(() => subjects.id, { onDelete: "cascade" }),
    termId: uuid("term_id")
      .notNull()
      .references(() => terms.id, { onDelete: "cascade" }),
    teacherId: uuid("teacher_id").references(() => users.id, {
      onDelete: "set null",
    }),
    title: text("title").notNull(),
    description: text("description"),
    dueDate: date("due_date").notNull(),
    attachmentUrl: text("attachment_url"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [index("homework_class_due_idx").on(table.classId, table.dueDate)]
);

export const homeworkSubmissions = pgTable(
  "homework_submissions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    assignmentId: uuid("assignment_id")
      .notNull()
      .references(() => homeworkAssignments.id, { onDelete: "cascade" }),
    studentId: uuid("student_id")
      .notNull()
      .references(() => students.id, { onDelete: "cascade" }),
    note: text("note"),
    fileUrl: text("file_url"),
    submittedAt: timestamp("submitted_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("homework_sub_unique_idx").on(
      table.assignmentId,
      table.studentId
    ),
  ]
);

// Stage 9: Pre-computed Results & Report Cards
export interface SubjectResultItem {
  subjectId: string;
  subjectName: string;
  classScore: number;
  examScore: number;
  totalScore: number;
  grade: string;
  remark: string;
  subjectHighest: number;
  subjectLowest: number;
}

export const resultSummaries = pgTable(
  "result_summaries",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    studentId: uuid("student_id")
      .notNull()
      .references(() => students.id, { onDelete: "cascade" }),
    classId: uuid("class_id")
      .notNull()
      .references(() => classes.id, { onDelete: "cascade" }),
    termId: uuid("term_id")
      .notNull()
      .references(() => terms.id, { onDelete: "cascade" }),
    overallScore: integer("overall_score").notNull().default(0),
    overallAveragePct: integer("overall_average_pct").notNull().default(0),
    overallGrade: text("overall_grade").notNull().default("-"),
    positionInClass: integer("position_in_class").notNull().default(1),
    classSize: integer("class_size").notNull().default(1),
    classAveragePct: integer("class_average_pct").notNull().default(0),
    subjectBreakdown: jsonb("subject_breakdown")
      .$type<SubjectResultItem[]>()
      .notNull()
      .default([]),
    attendancePresent: integer("attendance_present").notNull().default(0),
    attendanceTotal: integer("attendance_total").notNull().default(0),
    teacherRemark: text("teacher_remark"),
    headRemark: text("head_remark"),
    verificationToken: text("verification_token").notNull(),
    publishedAt: timestamp("published_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    cachedPdfUrl: text("cached_pdf_url"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("result_summaries_student_term_idx").on(
      table.studentId,
      table.termId
    ),
    index("result_summaries_class_term_idx").on(table.classId, table.termId),
    uniqueIndex("result_summaries_token_idx").on(table.verificationToken),
  ]
);

// Stage 10: Payments Ledger
export const paymentsLedger = pgTable(
  "payments_ledger",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    studentId: uuid("student_id")
      .notNull()
      .references(() => students.id, { onDelete: "cascade" }),
    termId: uuid("term_id")
      .notNull()
      .references(() => terms.id, { onDelete: "cascade" }),
    amountPesewas: integer("amount_pesewas").notNull(),
    platformSharePesewas: integer("platform_share_pesewas").notNull(),
    schoolSharePesewas: integer("school_share_pesewas").notNull(),
    currency: text("currency").notNull().default("GHS"),
    provider: text("provider").notNull().default("paystack"),
    providerReference: text("provider_reference").notNull(),
    channel: text("channel"),
    status: text("status").notNull().default("pending"),
    feeExempt: boolean("fee_exempt").notNull().default(false),
    exemptReason: text("exempt_reason"),
    paidAt: timestamp("paid_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("payments_ledger_ref_idx").on(table.providerReference),
    index("payments_ledger_student_term_idx").on(
      table.studentId,
      table.termId
    ),
  ]
);

// Stage 12: Announcements, Notification Queue, Timetable
export const announcements = pgTable(
  "announcements",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    title: text("title").notNull(),
    body: text("body").notNull(),
    audience: text("audience").notNull().default("all"),
    classId: uuid("class_id").references(() => classes.id, {
      onDelete: "set null",
    }),
    authorId: uuid("author_id").references(() => users.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [index("announcements_created_idx").on(table.createdAt)]
);

export const notificationQueue = pgTable(
  "notification_queue",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    recipientUserId: uuid("recipient_user_id").references(() => users.id, {
      onDelete: "cascade",
    }),
    recipientPhone: text("recipient_phone"),
    recipientEmail: text("recipient_email"),
    channel: text("channel").notNull().default("in_app"),
    category: text("category").notNull(),
    title: text("title").notNull(),
    body: text("body").notNull(),
    status: text("status").notNull().default("pending"),
    batchKey: text("batch_key"),
    sentAt: timestamp("sent_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("notification_queue_status_idx").on(table.status),
    index("notification_queue_batch_idx").on(table.batchKey),
  ]
);

export const timetableSlots = pgTable(
  "timetable_slots",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    classId: uuid("class_id")
      .notNull()
      .references(() => classes.id, { onDelete: "cascade" }),
    subjectId: uuid("subject_id")
      .notNull()
      .references(() => subjects.id, { onDelete: "cascade" }),
    teacherId: uuid("teacher_id").references(() => users.id, {
      onDelete: "set null",
    }),
    dayOfWeek: integer("day_of_week").notNull(), // 1=Mon .. 5=Fri
    startTime: text("start_time").notNull(), // HH:MM
    endTime: text("end_time").notNull(), // HH:MM
    room: text("room"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("timetable_class_day_idx").on(table.classId, table.dayOfWeek),
    index("timetable_teacher_day_idx").on(table.teacherId, table.dayOfWeek),
  ]
);
