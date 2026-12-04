# School Management System: AI Build Prompt and Features

## START HERE: Build Order for Your AI

This document is the full plan for a white-label school management system with two apps: the School Site (students, parents, teachers, school admin) and the Admin App (you, the platform owner). Give your AI this whole document, then tell it to follow the order below. Do one stage at a time, test it, and only then move to the next.

**Rules for the AI, applying to every stage**

- Read the whole document first, then ask me any questions before writing code.
- Build one stage at a time. At the end of each stage, summarize what was built, list the files, and explain exactly how to run and test it. Wait for my approval before the next stage.
- Follow the design rules in Part 6 on every screen, and the free-tier performance rules in Part 1 on every query.
- Both apps share one database schema package. One database per school. No school-specific text, color, or image may be hard-coded.

**Build order**

| Stage | What to build | Which part to use |
| --- | --- | --- |
| 1 | Project setup: two Next.js apps, the shared schema package, environment variables, the free hosting and tools setup (Vercel, Cloudflare Pages, R2, Resend), and the design system (colors, fonts, spacing, reusable components) | Part 1 (tech stack, multi-school deployment), Part 9 (tools and hosting plan), and Part 6 (design system first) |
| 2 | Database schema for schools, users, roles, students, classes, subjects, terms, and the school profile | Part 1, Part 4 (shared database), and Part 8 (school profile) |
| 3 | Login and role-based access for both apps, including two-factor for the admin app | Part 1 (roles, security) and Part 4 (who uses it) |
| 4 | Admin App: schools list and the onboarding wizard with branding and image upload, so you can create and launch a school | Part 8 |
| 5 | School Site: landing page and theming that render from the school profile, plus the Coming soon page | Part 8 and Part 6 (landing page, login page) |
| 6 | Bulk student import and PIN sheets, then adding teachers and classes | Part 7 |
| 7 | Teacher tools: attendance, assessments, and fast score entry | Part 5 (teacher dashboard, assessments) |
| 8 | Student and parent portals with live scores, progress charts, homework, and notices | Part 5 and Part 6 (screens) |
| 9 | Results workflow: approve, publish, pre-computed results, report card and PDF, with visibility rules | Part 1 (assessment and results, report cards) and Part 5 (visibility rules) |
| 10 | Payments: both collection modes, Paystack subaccounts, webhook, ledger, and the pay-to-view result screen | Part 1 (business model) and Part 4 (payment modes) |
| 11 | Admin App: payments ledger, revenue dashboard, payouts, and settlement for school-collected mode | Part 4 (modules) |
| 12 | Notifications (SMS and email batching), announcements, and timetable | Part 5 and Part 1 |
| 13 | System health, audit log, and support tools | Part 4 |
| 14 | Load testing for result day, security review, and the deployment checklist | Part 1 (free-tier scale, deployment) and Part 3 (reality check) |

**First message to give your AI** Paste this after the document: I have given you the full plan. Read all of it, then ask me your questions. When I say go, start with Stage 1 only, and stop when it is finished so I can test it.

**Which parts are reference and which are prompts**

- Part 1 is the master prompt and Part 2 is a feature checklist.
- Part 3 is a free-tier reality check to keep in mind.
- Parts 4, 5, 7, and 8 each end with a prompt addition for that area. Parts 6 holds the design rules and screens.

## Part 1: The Master AI Prompt

Copy everything inside this section and give it to your AI coding assistant.

---

**ROLE** You are a senior full-stack engineer. Build a production-ready, multi-school-ready School Management System (SMS) as a white-label product. I will deploy one separate instance per school, so everything school-specific must be controlled by configuration and environment variables, never hard-coded.

**TECH STACK (fixed)**

- Next.js (App Router) with TypeScript
- Tailwind CSS and shadcn/ui for the interface
- Neon serverless Postgres (free plan) with Drizzle ORM and the Neon serverless driver (HTTP/pooled connection)
- Hosting on Vercel (free Hobby plan)
- Auth: Auth.js (NextAuth) or Lucia with credentials login, password hashing with argon2 or bcrypt, secure httpOnly cookies
- Payments: Paystack (Mobile Money and card, Ghana cedis GHS) with webhook verification. Keep the payment layer behind an interface so Hubtel or another provider can be swapped in.
- File storage: Cloudflare R2 or Vercel Blob free tier for logos, photos, and PDFs
- SMS and email: Arkesel or mNotify for SMS (Ghana), Resend for email. Both optional and behind feature flags.

**BUSINESS MODEL (core to the design)** The school pays nothing. Revenue comes only from a result-access fee. At the end of each term, each student pays a fixed fee (configurable per school, for example GHS 150) to unlock and view their end-of-term results. Every successful payment is split automatically by a configurable percentage (for example 55% platform owner, 45% school). Build:

- A per-school settings page for: result fee amount, revenue split percentages, currency, payment provider keys.
- A payments ledger recording every transaction: student, term, amount, platform share, school share, provider reference, status, timestamp.
- Idempotent webhook handling so a payment is never counted twice.
- One payment unlocks one student's results for one term, permanently (they can re-view without paying again).
- Dashboards for the platform owner (all revenue, per-term totals, split owed) and for the school (their share, number of students paid and unpaid, exportable statements as CSV and PDF).
- Optional settlement tracking: mark payouts to the school as paid, with a reference and date.
- Fee waivers: admin can mark a student as exempt (scholarship or special case).

**ROLES AND PERMISSIONS (role-based access control)** Super Admin (platform owner), School Admin, Head Teacher or Principal, Teacher, Class Teacher, Accountant or Bursar, Student, Parent or Guardian. Enforce permissions on the server for every action, not just in the interface.

**CORE MODULES**

1. School setup: name, logo, motto, colors (theme per school), address, contacts, academic calendar, terms, grading scale, class and subject structure.
2. Student management: admission, profiles, photo, guardian links, class assignment, promotion at end of year, bulk import from CSV or Excel, transfer and graduation records.
3. Staff management: teacher profiles, subject and class assignments, simple attendance.
4. Classes and subjects: classes, streams or arms, subject allocation, timetable builder with clash detection.
5. Attendance: daily class attendance by teachers, absence reports, parent notification.
6. Assessment and results: teachers enter continuous assessment (class score) and exam score per subject, with configurable weights (for example 30/70 or 40/60). Automatic total, grade, remark, position in class, class average, and subject highest and lowest. Teachers submit, class teacher reviews, head approves, then the head publishes. Results are only visible to students after publish AND payment.
7. Report cards: auto-generated, printable, downloadable PDF with school logo, grading key, teacher and head remarks, attendance summary, next term reopening date, and a QR code for verification.
8. Result checking portal (the money page): student logs in with student ID and PIN or password, sees term summary, pays the fee, then results unlock instantly after payment confirmation. Must be extremely fast and mobile first.
9. Fees (optional school fees module): fee structures, invoices, partial payments, receipts, arrears, with a separate ledger from the result-access fee.
10. Announcements and notices: school-wide or class-specific, with an optional SMS or email push.
11. Parent portal: link multiple children, view attendance, notices, pay result fees, download reports.
12. Library, assignments, and e-learning (phase 2): homework posting, file uploads, due dates.
13. Events calendar and exams timetable.
14. Audit log: who changed which score and when. Score edits after publishing require a reason and are fully logged.
15. Reports and analytics: performance trends, subject analysis, attendance rates, payment collection rate by class.

**RESPONSIVE DESIGN (non-negotiable)**

- Mobile first. Most students will use cheap phones on slow networks, so keep pages light, avoid heavy libraries, and use server components wherever possible.
- Fully responsive across phone, tablet, laptop, and desktop, with a collapsible sidebar on desktop and a bottom navigation or drawer on mobile.
- Tables become cards on small screens.
- Installable as a PWA with offline-friendly shell, and a light and dark mode.
- Accessible: proper labels, contrast, keyboard navigation.

**FREE-TIER SCALE AND PERFORMANCE (critical)** Assume up to 3,000 students per school, with a result-release day where many students log in within the same hours. I am on Vercel Hobby and Neon Free, so design carefully:

- Use the Neon pooled connection string and the serverless driver. Never open a new heavy connection per request. Keep queries few and indexed.
- Add database indexes on student id, term id, class id, and payment reference. Avoid N+1 queries.
- Pre-compute results: when the head publishes, calculate totals, grades, and positions once and store them in a results summary table. Result viewing then becomes one cheap indexed read, not a heavy calculation.
- Cache static and semi-static data (school settings, grading scale, class lists) with Next.js caching and revalidation tags.
- Rate limit login, PIN attempts, and payment initiation (use Upstash Redis free tier or a simple Postgres-based limiter).
- Staggered release: let admins release results by class or by scheduled batches (for example Form 1 in the morning, Form 2 in the afternoon) to flatten traffic spikes.
- Queue-like behavior for payment webhooks: acknowledge fast, process idempotently, and never block on SMS or email.
- Generate report-card PDFs on demand and cache the file in storage after the first generation rather than regenerating each time.
- Keep serverless functions short, avoid long-running tasks, and paginate every list.
- Add a lightweight health and usage page for the owner showing database usage, so I can see when I am close to free limits.
- Document in the README the realistic concurrency limits of the free plans, the warning signs, and and what to do if a school grows.

**MULTI-SCHOOL DEPLOYMENT**

- One codebase, one deployment and one Neon database per school.
- All school identity (name, logo, theme, fee, split, payment keys, SMS keys) comes from environment variables and a settings table.
- Provide a seed script that creates the first Super Admin and School Admin, default grading scale, and sample terms.
- Provide a step-by-step deployment checklist: create Neon project, set env vars, run migrations, seed, deploy to Vercel, add custom domain, configure Paystack webhook.

**SECURITY** Server-side validation with Zod on every input. CSRF protection, secure headers, parameterized queries through the ORM, hashed passwords and PINs, forced password change on first login, session expiry, and protection against students viewing each other's results (check ownership on every read). Never expose secret keys to the client. Back up guidance: scheduled export of key tables.

**DELIVERABLES, IN ORDER**

1. Project structure and folder layout.
2. Full Drizzle database schema with relations and indexes.
3. Environment variable list (.env.example).
4. Auth and role-based access control.
5. School settings and theming.
6. Student, staff, class, and subject modules with CSV import.
7. Assessment entry, approval workflow, publishing, and pre-computed results.
8. Payment flow with Paystack, webhook, ledger, and revenue split.
9. Result checking portal and report card PDF.
10. Dashboards (owner, school, teacher, student, parent).
11. Attendance, announcements, timetable.
12. README with deployment steps, scaling notes, and testing checklist.

Build it phase by phase. After each phase, stop, summarize what was built, list the files created, and tell me how to run and test it before continuing. Ask me any clarifying question before you start if something is unclear.

---

## Part 2: Feature Checklist for a School Management System

### Must-have (launch version)

- Role-based login for admin, teachers, students, parents, and bursar
- Student and staff records with CSV bulk import
- Classes, subjects, and teacher assignments
- Score entry with automatic grading, totals, and positions
- Approval and publish workflow for results
- Pay-to-view result portal with mobile money and card
- Printable and downloadable report cards with QR verification
- Revenue split ledger and dashboards for owner and school
- Attendance tracking
- Announcements
- Audit log for score changes
- Mobile-first responsive design and PWA install

### Strongly recommended (version two)

- Parent portal with multiple children
- SMS and email notifications for results, fees, and absences
- Timetable builder with clash detection
- School fees module with invoices and receipts
- Analytics on performance and payment collection
- Assignments and homework uploads
- Events calendar

### Nice-to-have (later)

- Library management
- Transport and hostel management
- Online exams and quizzes
- Student and staff ID card generator
- Alumni records
- Messaging between teachers and parents
- Multi-language support

## Part 3: Free-Tier Reality Check

- The real risk is not 3,000 accounts, it is many people hitting the database at once on result day. Pre-computed results, caching, rate limiting, and staggered release by class are what keep you safe.
- Free Neon databases pause when idle and have monthly compute limits, so the first request after a quiet period can be slow. Warn schools about this, or schedule a light ping before release day.
-
- Test with a load tool such as k6 before launch, simulating a few hundred simultaneous logins.
- Once the first school proves the model, use the income to upgrade whichever free limit you reach first.

---

## Part 4: The Admin Dashboard Prompt (Separate App)

This is a second, separate Next.js app that you host on its own Vercel project. It shares the same Neon database as the school website and is where you, the platform owner, control payments, schools, and revenue. Give this whole section to your AI.

---

**ROLE** You are a senior full-stack engineer. Build the Admin Dashboard for my School Management System. It is a separate Next.js app from the school-facing website, deployed on its own Vercel project and its own domain (for example admin.mydomain.com), but connected to the same Neon Postgres database as the school site.

**TECH STACK (fixed)** Next.js App Router with TypeScript, Tailwind CSS, shadcn/ui, Drizzle ORM with the Neon serverless driver, Auth.js for login, Zod for validation. Free plans on Vercel and Neon.

**SHARED DATABASE, NO DRIFT**

- Put the Drizzle schema in one shared package (a small private npm package or a git submodule) that both apps import, so the two apps can never disagree about table structure.
- Only the admin app runs migrations. The school site never changes the schema.
- Create two separate Postgres roles. The school site role gets only the permissions it needs (read and write on students, scores, attendance; insert on payments; read-only on settings). The admin role gets full access. The admin app uses its own connection string.
- Use the Neon pooled connection string in both apps and keep queries few and indexed, because both apps share one free compute allowance.

**ONE DATABASE PER SCHOOL**

- Every school gets its own Neon project and database, plus its own Vercel deployment of the school site. Data is never shared between schools.
- The admin app keeps a schools registry table in its own admin database. Each row holds the school's name, domain, status, collection mode, and its Neon connection string, encrypted at rest with AES-256-GCM. Connection strings are never sent to the browser.
- The admin app connects to a school's database only when needed (to read the ledger, run migrations, or support a student), using the pooled connection string, and closes it quickly.
- The shared schema package is used to run migrations across every school database from one admin command, with a per-school status (up to date, failed, pending) and a safe retry. Never run a migration on all schools blindly: run it on one test school first.
- The two-role rule above applies inside each school's database.

**PAYMENT COLLECTION MODES (set per school in the admin app)** Each school has a collection mode field, chosen by the owner when the agreement is signed. Build both modes and make the school site behave differently depending on the mode.

Mode A: Collected through the platform.

- The school site lets students pay online for results. Money goes through the platform owner's main Paystack account.
- When the school is added, the admin app creates a Paystack subaccount under the owner's main account using the Paystack Subaccounts API. The subaccount stores the school's business name, settlement bank or mobile money provider and number, and the school's percentage share. Save the returned subaccount code against the school.
- On each payment, initialize the Paystack transaction with the subaccount code and let Paystack split the money automatically, so the school's share settles to the school's mobile money or bank account and the rest stays with the platform. Decide and document who bears Paystack's transaction fee (use the bearer setting) and show the net amounts in the ledger.
- Verify every payment through the webhook signature, record it idempotently, and unlock that student's results for that term.
- The admin app shows each school's subaccount status and lets the owner update settlement details, with a Test Connection check.

Mode B: Collected by the school.

- The school collects the result fee from students itself, outside the platform. The school site does not show a pay button.
- The platform owner and the school agree on a total due for the term, based on the number of students and the agreed fee and split. The admin app calculates and shows the amount the school owes the platform.
- The admin app records the school's payment to the platform (amount, date, reference, proof upload), and an Owner or Finance user marks the term as Settled.
- Result access is locked by default in this mode. Students can only view results once the owner opens the term, either for the whole school or class by class. The school admin sees a clear status such as Awaiting settlement or Open.
- Allow a partial settlement option: open access for some classes when part of the amount is paid, if the owner chooses.
- Send the school admin reminders as the end of term approaches and when settlement is overdue.

For both modes:

- The mode is stored per school and can be changed only by the Owner, with the change logged and applied from the next term, never mid-term.
- The school site reads the mode and the term's access state from the database and shows the right screen: pay now, awaiting school settlement, or results open.
- The ledger and revenue dashboard report both modes separately and together, so the owner always sees what was collected online, what the schools owe, and what has been settled.
- Add a clear per-school summary page showing mode, subaccount status (Mode A) or settlement status (Mode B), students paid or opened, and money due.

**WHO USES IT** Only the platform owner and trusted team members. Roles: Owner (everything), Finance (payments and payouts only), Support (view schools and reset accounts, no payment keys). Require strong passwords, two-factor authentication (authenticator app), short session expiry, login attempt limiting, and an optional IP allow-list. Every action goes into an audit log.

**MODULES**

1. Schools: add, edit, suspend, and archive a school. Each school has its name, logo, domain, status, contact person, and which deployment it points to.
2. Payment gateway settings: store the Paystack (or other provider) public key, secret key, and webhook secret per school. Encrypt secret keys at rest using AES-256-GCM with an encryption key held only in the admin app's environment variables. Never show a saved secret again, only a masked version, and never send secrets to the browser. Provide a Test Connection button.
3. Fee and split settings: result fee amount per school, currency, and the revenue split percentages (for example 55 platform, 45 school). Changes apply only to future terms, and every change is versioned with who changed it and when, so old transactions keep the split they were made under.
4. Term and results control: create terms, open or close result payment, release results by class or in scheduled batches, and see publish status per class.
5. Payments ledger: searchable, filterable list of every transaction by school, term, class, student, status, and date. Show provider reference, amount, platform share, and school share. Include refund and dispute flags and a manual reconcile tool to check a payment against the provider.
6. Revenue dashboard: totals today, this week, this term, and all time. Collection rate by school (students paid versus total students). Charts for revenue over time and by school. Amount owed to each school.
7. Payouts: calculate each school's share, record payouts as paid with reference and date, and generate a statement the school can download as PDF or CSV.
8. Admin user management: invite team members, assign roles, deactivate, and force a password reset.
9. Support tools: look up a student by name or ID, resend a result-unlock after a confirmed payment, reset a student PIN, and unlock a payment that was charged but not delivered.
10. System health: database size and connection usage against the Neon free limits, recent webhook failures, failed payments, and error counts, with a clear warning when usage nears the free-plan limits.
11. Notifications: email or SMS alerts for failed webhooks, large refunds, and payout due dates.
12. Audit log: immutable record of every change to settings, keys, fees, and payouts.

**HOW THE TWO APPS TALK**

- The school site reads fee and split settings from the shared database at payment time and records each payment in the ledger. The admin app reads and reports on that ledger.
- The Paystack webhook endpoint lives on the school site so it is fast and close to students, and verifies the signature using the encrypted keys. If you prefer a single webhook for all schools, put it in the admin app and make it idempotent. State clearly which choice you make and why.
- Never let the school site read the encrypted secret keys directly. Provide a small internal signed API from the admin app, or pass each school's own keys to that school's deployment as environment variables.

**DESIGN** Clean, fast, desktop-first but fully usable on a phone. Collapsible sidebar, searchable tables with pagination, CSV and PDF exports, light and dark mode.

**SECURITY** Server-side permission checks on every action, input validation with Zod, secure headers, CSRF protection, no secrets in client code, encrypted keys, rate limiting, and a clear key-rotation flow.

**DELIVERABLES, IN ORDER**

1. Folder structure and the shared schema package.
2. Environment variable list (.env.example) for the admin app.
3. Admin auth with roles and two-factor authentication.
4. Schools module.
5. Payment gateway settings with encryption.
6. Fee and split settings with versioning.
7. Payments ledger and reconciliation.
8. Revenue dashboard and payouts.
9. Support tools, system health, and audit log.
10. README with deployment steps and how it connects to each school's deployment.

Build it phase by phase. After each phase, summarize what was built, list the files, and tell me how to run and test it before continuing. Ask clarifying questions first if anything is unclear.

---

### Notes for you

- Both apps share one free Neon database, so their combined traffic counts toward the same limits. Keep the admin app light.
- Decision made: each school gets its own Neon database. Free Neon limits how many projects one account can hold, so you may need a separate Neon account per school or a paid plan as you grow. Keep a record of which account owns which school's database.
- Keep payment secrets out of git, out of logs, and out of the browser.

---

## Part 5: Portals and Daily-Use Features by Role

The school website has four portals inside one app: Teacher, Student, Parent, and School Admin. Each role logs in and lands on its own dashboard. The goal is that parents, students, and teachers use the system every week, not just on result day, which also makes parents more willing to pay the result fee.

### Teacher dashboard

- Home screen showing today's classes, pending score entries, and students flagged as struggling
- Quick score entry for a whole class: class tests, classwork, homework, quizzes, and exam scores, with a maximum mark per assessment
- Attendance register in a couple of taps, with late and excused options
- Post homework and assignments with due dates and file attachments
- Upload notes and learning materials per class and subject
- View class performance: average, highest, lowest, and a list of students below a chosen mark
- Message a parent or a whole class, with optional SMS
- Remarks and behavior notes per student
- Personal timetable and calendar
- Class teacher extras: review all subject scores for their class, approve before submission to the head, and see class attendance summaries

### Student dashboard

- Recent scores for class tests and classwork, with percentage and class average for comparison
- Subject-by-subject running average through the term
- Performance trend chart across the term
- Assignments with due dates and a status of pending or submitted, with upload of completed work
- Timetable, notices, and events calendar
- Attendance record
- Download notes and materials posted by teachers
- End-of-term report card section, locked until published and paid (or opened by the school in school-collected mode)

### Parent dashboard

- One login for several children, with a quick switcher
- Live view of classwork and class test scores as teachers enter them, for example: Maths class test, 17 out of 20, 85%
- Running average per subject and overall, with a progress chart across the term
- Attendance history and absence alerts
- Homework and assignment list so parents can see what is due
- School notices, events, and term dates
- Teacher remarks and behavior notes
- Notifications by SMS, email, or in-app when a new score, notice, or absence is posted, controllable by the parent
- Pay the end-of-term result fee, view the receipt, and download the report card after unlocking
- Message the class teacher

### School admin dashboard

- Whole-school overview: student count, attendance rate today, average performance by class, and payment status for the term
- Manage students, staff, classes, subjects, and timetable
- Assign teachers to classes and subjects, and see which teachers have not entered scores
- Early-warning list of students with falling scores or poor attendance
- Send announcements to everyone, a class, parents only, or teachers only
- Approve and publish end-of-term results by class or in batches
- Reports: class performance, subject performance, attendance, and result-fee collection status
- Settings: grading scale, assessment weights, terms, school branding, and visibility rules (see below)

### Visibility rules (important)

- Running scores and progress are visible to parents and students freely during the term, because this builds engagement and trust.
- The official end-of-term report card, with total score, grade, position in class, and teacher and head remarks, stays locked behind the result fee or the school-collected settlement.
- The school admin can turn each live-visibility item on or off: show or hide class test scores, show or hide class average, show or hide position trend. Teachers can mark an individual assessment as hidden until they have finished marking.
- Scores entered by teachers can be edited only within a set window, such as 48 hours, after which an edit requires a reason and is recorded in the audit log.

### Prompt addition for the AI: progress tracking

Copy this into your AI after the main school prompt:

**TASK** Add continuous progress tracking and role portals to the School Management System. Teachers, students, parents, and the school admin each get their own dashboard inside the same Next.js app, with role-based routing so every user lands on the right portal after login, and server-side permission checks on every read and write.

**ASSESSMENTS**

- Create an assessments table: school class, subject, term, type (class test, classwork, homework, quiz, exam), title, date, maximum mark, weight, and visibility flag.
- Create a scores table: assessment, student, mark, entered by, entered at, and edit history.
- Teachers enter scores for a whole class in a fast spreadsheet-style screen that works on a phone, with keyboard navigation on desktop, validation against the maximum mark, and autosave.
- Compute each student's running average per subject and overall using the configured weights, and store or cache the result so dashboards load with one cheap indexed query.
- When the term ends, the head publishes, and the official report card is built from these same scores, so nothing is entered twice.

**PARENT AND STUDENT VIEWS**

- Parents see only their linked children and students see only themselves. Enforce this on the server for every query.
- Show recent scores, subject averages, a term trend chart, attendance, homework, and notices.
- Respect the school's visibility settings and any hidden flags on assessments.
- Trigger a notification to linked parents when a new visible score is posted, batched so a teacher entering thirty scores does not send thirty messages. Send one summary per student, queued and rate limited, and never block the teacher's screen waiting for SMS.

**FREE-TIER PERFORMANCE**

- Keep dashboards light: server components, small queries, pagination, and cached summaries refreshed when scores change.
- Avoid recalculating averages on every page view. Update the summary rows when a score is saved.
- Index scores by student and assessment, and assessments by class, subject, and term.
- Add the new tables and any new indexes in the shared schema package so the admin app stays in sync.

**DELIVERABLES**

1. Schema additions for assessments, scores, summaries, notifications, and visibility settings.
2. Teacher score entry and attendance screens.
3. Student and parent dashboards with charts.
4. School admin overview, early-warning list, and visibility settings.
5. Notification batching.
6. Tests for permission checks, especially that a parent can never see another family's child.

Build it phase by phase, summarizing and explaining how to test after each phase, and ask questions before starting if anything is unclear.

---

## Part 6: Interface and Design Brief (Clean, Not AI-Looking)

The design goal: calm, aligned, and obvious. It should look like software built by a careful designer for a school, where a ten-year-old, a busy teacher, and a parent on a cheap phone can all find what they need without help. Give this whole section to your AI together with the main prompts.

---

**DESIGN PRINCIPLES** Follow these strictly. If a choice is a matter of taste, pick the plainer option.

**Color**

- One primary color per school (taken from the school's logo or chosen in settings), plus neutrals: white, light gray backgrounds, dark gray text. That is the whole palette.
- Use color only to mean something: the primary color for main buttons and the active menu item, green for success, amber for warnings, red for errors and overdue. Never use color just for decoration.
- No gradients, no glowing effects, no rainbow card headers, no colored backgrounds behind every stat. Cards are white with a thin light-gray border and no heavy shadows.
- Text must meet strong contrast. Body text is near-black on white.

**Typography**

- One font family only (Inter or system sans-serif). Two weights: regular and semibold.
- Body text at least 16px on phones. Page titles around 24px. Section titles around 18px. A clear size scale, never random sizes.
- Sentence case everywhere, no all-caps headings. Plain words: say Enter scores, not Assessment data ingestion.

**Icons**

- Use icons sparingly. A text label always sits next to an icon in the main menu. Never use an icon alone for an important action.
- One icon set only (Lucide), one size (20px), one stroke weight, aligned to the text baseline in a fixed-size box so they never sit crooked.
- No icons inside every card, heading, or table cell. If a screen works without an icon, leave it out.

**Layout and alignment**

- Use an 8px spacing grid. Every margin, padding, and gap is a multiple of 8 (or 4 for tight spots).
- Left-align text and numbers consistently. Numbers in tables are right-aligned with tabular figures so digits line up.
- Same page width, same padding, and same title position on every screen. A user should never feel the page jumped.
- Generous white space. Fewer things on screen, bigger and clearer.
- Rounded corners are small and consistent (6px to 8px), never pill-shaped everything.

**Components**

- Buttons: one primary action per screen, filled with the primary color. Secondary actions are outlined or plain text. Same height and padding everywhere.
- Tables on desktop, stacked cards on phones. Sticky header row, clear row spacing, subtle row highlight on hover.
- Forms: labels above fields, never placeholder-only labels. One column on phones. Errors appear right under the field in plain words, such as Enter a mark between 0 and 20.
- Empty states: a short sentence and one button, such as No scores yet. Enter scores. No cartoon illustrations.
- Loading: simple skeleton placeholders, not spinners everywhere.
- Confirm before destructive actions, and always show a clear success message after saving.

**Navigation (kid-proof)**

- Desktop: a fixed left sidebar with at most 7 items, each with a plain-word label, the current page highlighted, grouped simply. A small school logo and name at the top, and the user's name with a logout link at the bottom.
- Phone: a bottom bar with at most 4 to 5 items for the most-used pages, plus a More item. Large tap targets (at least 44px).
- A page title and one short line of help at the top of every screen, so users always know where they are.
- Never more than two clicks from the home screen to any common task.
- Breadcrumbs only on deep admin pages.
- Student and parent portals use the simplest wording and larger text than the staff portals.

**Things to avoid (the AI-generated look)**

- Multi-colored stat cards, gradient headers, glassmorphism, neon accents, decorative blobs, emoji used as icons, and stock hero banners inside dashboards.
- Walls of tiny cards with an icon each, mismatched icon sizes, and text that is not aligned with its icon.
- Placeholder text like Lorem ipsum, fake charts with made-up numbers, and generic names like John Doe in the final build.
- Animations beyond a quick, subtle fade or slide. No bouncing, no auto-playing motion.
- Dark mode is optional and must be just as clean, with the same single-accent rule.

---

**SPECIFIC SCREENS**

**Login page (all roles)**

- Centered white card on a light gray background. School logo and name at the top, then a role-neutral form: user ID or email, password, and a Log in button. A small Forgot password link below.
- Students log in with student ID and PIN. Keep the page to one screen with nothing else on it.

**Teacher: Home**

- Title: Good morning, Mrs. Mensah. One short line under it with today's date.
- Section Today's classes: a simple list of rows with time, class, subject, and an Enter attendance button.
- Section To do: scores not yet entered, shown as plain rows such as JHS 2 Maths class test, 12 students missing, with an Enter scores button.
- No decorative charts. At most one small summary line, such as Attendance taken for 3 of 5 classes today.

**Teacher: Enter scores**

- Top: dropdowns for class, subject, and assessment, with a maximum mark shown clearly.
- Below: a clean table with student number, name, and one score field per row. The cursor moves down with Enter. Invalid marks highlight in red with a short message. A Save button stays visible at the bottom, with a small line saying Saved just now after autosave.
- On phones, one student per row with a large number field.

**Student: Home**

- Title: Hello, Kwame. A short line with class and term.
- Section Recent scores: a simple list showing subject, test name, mark, and percentage. No charts crowding it.
- Section Homework due: a short list with due dates, and the nearest due date first.
- Section Notices: the latest three, with a link to see all.
- A plain card at the bottom, End of term results, showing Not yet available, Ready to view, or Pay GHS 150 to view, depending on the state.

**Parent: Home**

- A child switcher at the top if there is more than one child, shown as simple name tabs.
- Section Latest scores: list of the newest scores with subject, test, mark, and percentage.
- Section How is Ama doing: one clean line chart of the term average, and a table of subject averages below it. Single color for the line.
- Section Attendance: a short sentence, such as Present 41 of 44 days this term.
- Section Notices and a clear End of term results card, as in the student view.

**Parent and student: Pay for results**

- One screen, one purpose. The child's name, the term, the fee amount, and the payment options (mobile money first, card second), with a single large Pay button.
- After payment: a clear success screen, a receipt, and a button, View results. In school-collected mode this screen shows a plain message that the school will open results once settlement is done.

**Report card screen**

- Looks like a real school report card: school logo and name at the top, student details, a table of subjects with class score, exam score, total, grade, and remark, then position, attendance, and teacher and head remarks. Buttons to Print and Download PDF.
- Use a plain black-and-white friendly layout so it prints well on any printer.

**School admin: Home**

- Four plain numbers across the top in simple white cards: Students, Present today, Results published, Result fees paid. No colors on the numbers.
- Section Needs attention: a short list, such as 3 classes have not submitted scores, with a link to each.
- Section Announcements: latest items and a Post announcement button.

**School admin: Students list**

- A search box and class filter above a table: name, student number, class, guardian phone, and a Manage link per row. Add student and Import from Excel buttons at the top right. Pagination at the bottom.

**Admin app (platform owner): Home**

- A simple table of schools with name, collection mode, students, fees collected this term, and status. Above it, three plain totals: Collected this term, Owed by schools, Paid out. Everything else is one click away from the sidebar.

**Sidebar menus (labels only, no clutter)**

- Teacher: Home, My classes, Attendance, Enter scores, Homework, Messages, Timetable.
- Student: Home, Scores, Homework, Timetable, Notices, Results.
- Parent: Home, Scores, Attendance, Notices, Results, Messages.
- School admin: Home, Students, Staff, Classes and subjects, Results, Fees and payments, Announcements, Settings.
- Platform owner: Home, Schools, Payments, Payouts, Team, Health, Audit log.

---

**Prompt addition for the AI: design rules**

Copy this into your AI along with every build prompt:

**DESIGN INSTRUCTIONS** Build the interface to look like calm, professional school software, not a generic AI-generated template. Use one primary color per school plus white and gray neutrals; use color only to signal meaning. Use one font family, an 8px spacing grid, consistent alignment, small consistent corner radius, thin borders instead of shadows, and generous white space. Use icons sparingly: one icon set, one size, always paired with a text label in navigation, and never inside decorative cards. No gradients, no multicolored stat cards, no emojis as icons, no decorative illustrations, no placeholder or fake data. Use plain everyday words for every label and message so a child can use it. On phones use a bottom navigation bar and stacked cards, with tap targets of at least 44px. Every screen has a clear title and one line of help. Keep the sidebar to seven items or fewer. Before finishing each screen, check alignment of icons and text, consistent spacing, contrast, and that the main task is obvious within five seconds. Show me the screen and explain any design decision that departs from these rules.

**Design system first** Before building any pages, create a small design system: color tokens, type scale, spacing scale, and reusable components (button, input, select, table, card, badge, dialog, toast, empty state, page header, sidebar, bottom nav). Build every screen only from these components so the whole product stays consistent.

---

## Part 7: Bulk Student Import (School Admin and Platform Owner)

A school with 3,000 students cannot add them one by one. This module lets the school admin or the platform owner upload an Excel or CSV file, checks every row before saving anything, and creates all student accounts and parent links in one go.

### How it works for the user

1. Click Import students, then Download the template.
2. Fill in the template (or paste the school's existing list into it) and save it.
3. Upload the file.
4. The system shows a preview: how many rows are ready, how many have problems, and exactly what each problem is.
5. Fix the file and upload again, or import only the good rows.
6. After import, download the PIN sheet for each class to hand out.

### Template columns

| Column | Required | Notes |
| --- | --- | --- |
| Student number | Yes | Unique in the school. If blank, the system can generate one. |
| First name | Yes |  |
| Last name | Yes |  |
| Other names | No |  |
| Gender | Yes | Male or Female |
| Date of birth | No | Format day/month/year |
| Class | Yes | Must match a class that already exists, such as JHS 2 A |
| Guardian name | Yes |  |
| Guardian phone | Yes | Ghana format, used to link parents |
| Guardian email | No |  |
| Admission date | No |  |

### Rules

- The school admin can import only into their own school. The platform owner can import for any school through the admin app, which connects to that school's own database.
- Classes must exist before importing. Provide an option to import a classes list first, using the same preview and checking steps.
- Match existing students by student number so uploading the same file twice updates records instead of creating duplicates. Offer a choice: skip existing, or update existing.
- Parents are linked by guardian phone number. If the number already belongs to a parent account, the child is added to that account, so one parent with three children has one login.
- Each student gets a randomly generated PIN. Store only a hash of the PIN. Show the plain PIN once, in the downloadable PIN sheet, and allow the admin to reset a PIN later.
- Parents get a temporary password sent by SMS, if SMS is turned on, and must change it at first login.
- Photos are optional and uploaded separately later, matched by student number.

### Checks before saving (all shown in the preview)

- Missing required fields
- Duplicate student numbers inside the file or already in the system
- Class name that does not exist
- Invalid or impossible phone numbers, with the Ghana format normalized (for example 024 and +233 24 treated as the same number)
- Invalid dates or genders
- Names with extra spaces or odd capitalization are cleaned up automatically, and the preview says so

The preview screen shows three plain counts at the top: Ready, Will update, and Has problems. Below is a table of rows with problems, each with its row number and a short message in plain words, such as Row 42: class JHS 4 A does not exist. A Download problem rows button gives a file the school can fix and upload again.

### Handling 3,000 rows on free plans

- Read and validate the file on the server in chunks of about 200 rows, never loading everything into one huge query.
- Insert with batched inserts inside a transaction per chunk, so a failure never leaves half-created students.
- Hash PINs in chunks, since hashing is slow, and keep each server call short to stay inside Vercel's time limits. Run the import as a background job that processes chunk by chunk, with a progress bar the user can leave and return to.
- Save import jobs in a table: who uploaded, when, file name, counts, status, and errors, so every import is traceable and can be rolled back within a set time.
- Rate limit imports and cap file size and row count per upload, such as 5,000 rows.
- Run large imports when traffic is low, not on result day.

### Screens

- Import students page: a plain page with the Download template button, a file upload box, and a list of past imports underneath.
- Preview page: the three counts, the problem table, and two buttons, Import ready rows (primary) and Cancel.
- Progress page: one progress bar with a sentence such as 1,200 of 3,000 students added.
- Done page: a summary, Download PIN sheet by class, and View students.

### Prompt addition for the AI: student import

**TASK** Build a bulk student import module for the School Management System. It must work in the school site for the School Admin role, and in the separate admin app for the platform owner, who selects a school first and then imports into that school's own database. Share the parsing and validation code through the shared package so both apps behave identically.

**REQUIREMENTS**

- Accept CSV and Excel files. Provide a downloadable template. Parse with a well-known library, validate every row with Zod, and normalize Ghana phone numbers.
- Two-step flow: upload and preview first, with nothing saved, then confirm to import.
- Detect duplicates inside the file and against existing students by student number. Offer skip or update.
- Create or link parent accounts by guardian phone, so siblings share one parent login.
- Generate random PINs, store hashed values only, and produce a printable PIN sheet by class that is available once after import and can be regenerated only by resetting PINs.
- Process in chunks with a transaction per chunk, track progress in an import jobs table, and support rollback of a whole import within 7 days.
- Cap the upload at 5,000 rows and 5 MB. Rate limit the endpoint. Never block a request longer than the serverless time limit.
- Record every import in the audit log.
- Follow the design rules in Part 6: plain words, one primary button per screen, clear error messages with row numbers.

**DELIVERABLES**

1. Schema additions for import jobs and import errors in the shared package.
2. Template generator and file parser.
3. Validation and preview screen.
4. Chunked import with progress.
5. PIN sheet generation.
6. Rollback and audit log.
7. Tests using a sample file of 3,000 rows, including duplicates, bad phone numbers, and missing classes.

Build it phase by phase, explain how to test after each phase, and ask questions first if anything is unclear.

---

## Part 8: School Onboarding and Branding from the Admin Dashboard

After you sign an agreement with a school, you set everything up from your admin dashboard: the school's name, slogan, logo, photos, colors, and payment mode. The school's website reads these settings from its database and updates itself, so you never edit code or redeploy for a new school.

### The onboarding flow (a simple step-by-step wizard)

A Add school button in the admin app opens a wizard with one clear step per screen, a progress line at the top, and Back and Next buttons. Progress is saved after every step, so you can leave and finish later.

1. **School details.** School name, short name or abbreviation, slogan or motto, school type (for example Basic, JHS, SHS, or combined), address, town and region, main phone number, email, and website address if they have one.
2. **Branding.** Upload the logo, choose the primary color (a color picker with a live preview, plus an Auto-pick from logo button), and upload photos for the landing page: a main banner photo, plus a few gallery photos.
3. **Landing page content.** A short welcome message from the head, About the school text, the school's vision or core values, contact details, and optional sections such as Admissions and Gallery. Each section has a switch to show or hide it.
4. **Academic setup.** Academic year and terms with start and end dates, classes and streams, subjects, and grading scale. Offer templates, such as the standard Ghana basic school or SHS grading, so you are not typing everything from scratch.
5. **Money and payment mode.** The result fee, the revenue split, and the collection mode (collected through the platform, or collected by the school), as described in Part 4. In platform mode, enter the school's mobile money or bank details to create the Paystack subaccount.
6. **People.** Create the first School Admin account, with name, phone, and email. The system sends a temporary password and forces a password change at first login. Then offer Import students (Part 7) and Add teachers (single or by import).
7. **Domain and launch.** Choose how the school site is reached (a subdomain you control, or the school's own domain), see a checklist of what is complete, and press Go live. Until then the school site shows a simple Coming soon page.

### Where branding is stored and how the school site uses it

- A school profile table in the school's own database holds the name, short name, slogan, address, contacts, primary color, logo address, banner address, gallery image addresses, welcome message, about text, and section visibility switches.
- The admin app writes to this table through the same secure connection it uses for everything else. Images go to file storage (Vercel Blob or Cloudflare R2), and only their addresses are stored in the database.
- The school site reads the profile on every page and applies it: the name and logo in the header and on the login page, the slogan under the name, the primary color as the single accent color, the banner on the landing page, and the gallery. Report cards and receipts use the same name and logo.
- Cache the profile with Next.js revalidation tags. When you save changes in the admin app, the school site is told to refresh that profile within moments, so edits show up quickly without hammering the free database.
- The school's page title, sharing preview image, and favicon are generated from the profile too, so the school looks properly branded when its link is shared on WhatsApp.

### Image handling (keeps the site fast on cheap phones)

- Accept JPG, PNG, or WebP, with a size limit per image, such as 5 MB.
- Automatically resize and compress on upload and create small, medium, and large versions. Use the Next.js image component so phones load the small version.
- Logo: show a live preview and warn if it is too small or blurry. Accept a transparent PNG or SVG for best results.
- Banner and gallery photos: let the user crop to the right shape before saving, and add a short caption and alt text for each photo.
- Limit gallery size, such as 12 photos, to protect free storage.
- Replacing an image deletes the old file so storage does not fill up.

### Who can edit what, after launch

- You, as platform owner, can edit everything for any school.
- The School Admin can edit the welcome message, About text, gallery, contacts, notices, and photos, because those are the school's own content. They cannot change the payment mode, fee, split, or domain.
- Every change to the profile is recorded in the audit log, and you can restore the previous version if something goes wrong.

### Screens

- **Schools list (admin app):** a table with school name, status (Setting up, Live, Suspended), collection mode, and an Open button. Add school button at the top right.
- **Onboarding wizard:** one step per screen with a progress line. The Branding step has a live preview of the school's landing page header on the right, so you see the logo, name, slogan, and color together before saving.
- **School profile page (admin app):** tabs named Details, Branding, Landing page, Academics, Payments, and People, each a simple form with one Save button.
- **Launch checklist:** a plain list with a tick beside each completed item, and Go live enabled only when every required item is done.
- **School landing page (school site):** logo, school name and slogan at the top, banner photo, a short welcome, About, gallery, contact details, and a clear Log in button. Keep it plain and fast, following the design rules in Part 6.

### Prompt addition for the AI: onboarding and branding

**TASK** Build school onboarding and branding in the admin app, and make the school site render entirely from that data. No school-specific text, color, or image may be hard-coded anywhere in either app.

**REQUIREMENTS**

- Create a school profile table in the shared schema package, with all branding and landing page fields, section visibility switches, and a version number for each save.
- Build the seven-step onboarding wizard in the admin app with saved progress, validation on every step, and a launch checklist that blocks Go live until the required items are done.
- Add image upload with type and size checks, automatic resizing into several sizes, cropping for banner and gallery, alt text, and cleanup of replaced files. Store only image addresses in the database.
- Add a live preview of the school's header and landing page on the Branding step.
- Make the school site read the profile server-side, apply the primary color through design tokens (CSS variables), and use the profile for the header, login page, landing page, report cards, receipts, page titles, favicon, and share preview image.
- Cache the profile with revalidation tags and add a secure endpoint on the school site that the admin app calls after each save to refresh the cache.
- Add the School Admin role's limited editing screen for welcome message, About text, gallery, and contacts, with permission checks on the server.
- Add version history for the profile with a Restore previous version button, and write every change to the audit log.
- Show a Coming soon page on the school site until the school is set to Live.
- Follow the design rules in Part 6: plain words, one primary button per screen, aligned and uncluttered.

**DELIVERABLES**

1. Schema additions for the school profile and profile versions.
2. Onboarding wizard with saved progress and launch checklist.
3. Image upload, processing, and storage.
4. School site theming and landing page rendered from the profile.
5. Cache refresh endpoint and School Admin content editing.
6. Version history, restore, and audit log.
7. Tests: a new school can be created and launched from the admin app with no code change, and a color or logo change shows on the school site shortly after saving.

Build it phase by phase, explain how to test after each phase, and ask questions first if anything is unclear.

---

## Part 9: Tools and Hosting Plan (Free Stack for Now)

The plan for the meantime is to launch the first school on free plans, with Vercel and Cloudflare Pages running alongside each other.

### The stack

| Need | Tool | How we use it |
| --- | --- | --- |
| Main hosting | Vercel (free plan) | Runs the School Site and the Admin App, including logins, results, and payments |
| Alongside hosting | Cloudflare Pages (free) | Serves public static pages and images, such as school landing pages, and acts as a fallback host |
| Database | Neon (free), one project per school | All school data, as decided in Part 4 |
| File storage | Cloudflare R2 (free tier) | Logos, school photos, notes, and cached report card PDFs. No fee when people download files. |
| Email | Resend (free tier) | Temporary passwords, payment receipts, and notices |
| SMS | Arkesel or mNotify | Parent alerts and PIN or password messages, as in Part 1 |
| Payments | Paystack | Subaccounts and splits, as in Part 4 |
| Logins | Our own login for students and parents (student ID and PIN). Clerk can be considered for the Admin App only. | Clerk's free tier caps monthly active users and does not suit student ID and PIN logins well. |

### Important warnings

- We are starting on the free plans for now, to launch the first school and get some funds. The free plans have limits, so watch usage and keep the app light.
- Vercel Hobby includes 100 GB of data transfer a month. Resized images and R2 for photos help keep the School Site under this.
- Cloudflare Pages has unlimited bandwidth for static files, but dynamic pages run as functions with limits on daily requests and CPU time. Use it for public pages and images, not as the only host for logins and results.
- Free Neon limits the number of projects per account, so you may need a separate Neon account per school or a paid plan as you grow.

### How the pieces split the work

- Public pages (school landing page, gallery, about, contacts) can be served as static pages through Cloudflare Pages, so visitors never touch the free Vercel allowance.
- Everything that needs a login or database (portals, score entry, results, payments) runs on Vercel.
- All uploaded images and files live in Cloudflare R2, and only their addresses are stored in the database.

### Upgrade path

1. Launch and test with the first school on the free stack.
2. When funds allow, upgrade whichever free plan limit is being reached first.
3. Upgrade Neon compute for any school that grows or sees slow first requests.
4. Keep Cloudflare Pages and R2 for static pages and files.

### Prompt addition for the AI: hosting and tools

**TASK** Configure the project for the free hosting stack above. Use Vercel for the dynamic apps, Neon for each school database, Cloudflare R2 for all file storage through its S3-compatible API, Resend for email, and the SMS provider behind a feature flag. Build the public school landing page so it can be served statically and cached, and document how to deploy it to Cloudflare Pages as an alternative host. Keep every external service behind a small interface, so a provider can be swapped without rewriting the app. Add a README section listing every free-tier limit we depend on and the warning signs of reaching each.
