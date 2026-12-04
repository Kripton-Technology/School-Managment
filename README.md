# School Management System (White-Label)

Two-app monorepo using **npm workspaces**:

- `apps/school-site` — School-facing web app (students, parents, teachers, school admin)
- `apps/admin-app` — Platform owner dashboard (school registry, onboarding, Paystack subaccounts, single Paystack webhook, payouts, system health)
- `packages/shared` — Shared Drizzle schemas, Zod validators, and provider interfaces (with local/console fallbacks)
- `packages/ui` — Shared design system (CSS tokens + accessible mobile-first components)

---

## Local Development

```bash
# Install dependencies from the repo root
npm install

# Run School Site (http://localhost:3000)
npm run dev:school

# Run Admin App (http://localhost:3001)
npm run dev:admin

# Typecheck all workspaces
npm run typecheck

# Build both apps
npm run build
```

Copy `.env.example` to `.env.local` inside `apps/school-site` and `apps/admin-app` when configuring databases and secrets in later stages.

---

## Vercel Deployment (Two Projects, One Repo)

Create **two separate Vercel projects** pointing to this same Git repository:

1. **School Site Project** (one deployment per school)
   - Root Directory: `apps/school-site`
   - Build Command: `cd ../.. && npm run build:school`
2. **Admin App Project** (one deployment for the platform owner)
   - Root Directory: `apps/admin-app`
   - Build Command: `cd ../.. && npm run build:admin`

> **IMPORTANT — Vercel Plan Warning:** Vercel's free **Hobby** plan is strictly for **non-commercial use**. Once you launch a school commercially and collect result-access fees, you must upgrade to a paid Vercel plan (Pro).

---

## Payment & Webhook Architecture

- The platform owner's `PAYSTACK_SECRET_KEY` lives **only** in `apps/admin-app`. `apps/school-site` never holds it.
- Paystack allows one webhook URL per account; that single idempotent webhook lives in `apps/admin-app`.
- Every payment carries `schoolId`, `studentId`, and `termId` in metadata.
- `apps/school-site` calls `apps/admin-app` over a signed internal API to initialize and verify payments immediately after checkout, while the Admin App webhook acts as the guaranteed backup if a user closes the browser early.

---

## Free-Tier Limits & Warning Signs

| Service | Free-Tier Limit | Warning Sign | Action |
| --- | --- | --- | --- |
| **Vercel Hobby** | Non-commercial only; 100 GB bandwidth/mo; 10s serverless timeout | Commercial launch or function timeouts on bulk imports/PDFs | Upgrade to Vercel Pro before commercial launch |
| **Neon Free** | Limited compute hours/mo; auto-suspends after 5 min idle; project count limit per account | Cold-start lag on first morning login; approaching compute quota | Ping DB lightly before result release; upgrade Neon compute as schools grow |
| **Cloudflare R2** (added after Stage 14) | 10 GB storage/mo; zero egress fees | Approaching 10 GB across school galleries & cached PDFs | Cap gallery to 12 photos/school, compress uploads, delete replaced files |
| **Resend** | 3,000 emails/mo (100/day) | Daily email limit reached during bulk parent notices | Batch notifications; upgrade Resend plan when needed |
| **Paystack** | Per-transaction fee | N/A (pay-as-you-go) | Configure subaccount fee bearer per school agreement |

---

## Step-by-Step Deployment Checklist

1. **Create Neon Databases**:
   - Create one Neon project for the Admin App (`ADMIN_DATABASE_URL` pooled connection string).
   - Create one Neon project per school (`DATABASE_URL` pooled connection string).
2. **Push Schemas & Seed**:
   ```bash
   export ADMIN_DATABASE_URL="postgresql://..."
   export DATABASE_URL="postgresql://..."
   export ENCRYPTION_KEY="your-64-char-hex-key"

   npm run db:push:admin --workspace=@sms/shared
   npm run db:push:school --workspace=@sms/shared
   npm run db:seed --workspace=@sms/shared
   ```
3. **Configure Vercel Projects**:
   - **Admin App** (`apps/admin-app`): set `ADMIN_DATABASE_URL`, `AUTH_SECRET`, `AUTH_URL`, `ENCRYPTION_KEY`, `INTERNAL_API_SECRET`, `PAYSTACK_SECRET_KEY`, `PAYSTACK_PUBLIC_KEY`.
   - **School Site** (`apps/school-site`): set `DATABASE_URL`, `AUTH_SECRET`, `AUTH_URL`, `SCHOOL_ID`, `ADMIN_APP_URL`, `INTERNAL_API_SECRET`.
4. **Configure Paystack Webhook**:
   - In your Paystack Dashboard, set the single Webhook URL to:
     `https://<your-admin-domain>/api/webhooks/paystack`
5. **Security & Launch Checks**:
   - Sign in to Admin App, enable 2FA at `/security/2fa`, and change default seeded passwords.
   - Run `npm run typecheck && npm test && npm run build`.
   - Before result day, run the k6 load test (`scripts/load-test-result-day.k6.js`) and publish results class-by-class.
# School-Managment
