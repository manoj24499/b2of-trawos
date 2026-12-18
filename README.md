# Little Scholars

Web app for a 15-day kids study camp: parent mobile web, event kiosk, and admin dashboard.
Design canvas: https://claude.ai/artifact/NKBd8uz8cevhxThPNrtsUo

## Stack
Next.js (App Router) + TypeScript, Tailwind CSS v4, PostgreSQL + Prisma, zod, jose sessions, exceljs exports.

## Reused from `checkin-app` (copied, never edited there)
`lib/`: rateLimit, actionLimit, readJsonBody, photoUpload, csv, istTime, pagination, cors, clientInfo, isProduction, appUrl.
`components/CameraCapture.tsx`. `lib/prisma.ts` is adapted (own photo columns).
The check-in app is not modified; copies here evolve independently.

## Routes
`/parent`, `/kiosk`, `/admin`, `/api/health`

## Setup
```
cp .env.example .env   # fill DATABASE_URL, SESSION_SECRET
npm install
npx prisma migrate dev --name init
npm run dev
```

## Auth (parent)
Mobile number + 6-digit OTP, no passwords. Code: 5 min expiry, 3 tries, 30 s resend cooldown, rate-limited per IP and mobile.
Session: signed JWT in an httpOnly cookie (`ls_parent`, 30 days). `SMS_PROVIDER=console` logs codes in dev (and the API returns `devCode` outside production).
Routes: `POST /api/auth/otp/request`, `POST /api/auth/otp/verify`, `POST /api/auth/logout`, `GET /api/auth/me`; pages `/parent/login`, `/parent`.

## Local database
No PostgreSQL install needed: `npm run db:local` starts an embedded Postgres on port 5433 (data in `.pgdata`, gitignored).
Then `npx prisma migrate dev` once. Default `.env.example` already points at it.

## Registration (parent)
Steps 2-6 at `/parent/register/{parent,child,photo,pickup,consent}` then `/done`. Progress is saved per step; `/parent/register` resumes at the first unfinished one.
APIs: `PUT /api/parent/profile`, `POST /api/children`, `POST|GET /api/children/[id]/photo` (owner only), `POST /api/children/[id]/consent`, `POST /api/pickup-people`, `DELETE /api/pickup-people/[id]`.

## Parent home and daily actions
`/parent` (home: day progress, notice, child cards, shortcuts), `/parent/check-in`, `/parent/check-out`, `/parent/attendance`, `/parent/pickup-people`, `/parent/profile`.
Phone check-in needs a live camera photo and has no venue restriction. Check-out records the collector, generates a 4-digit pickup code and SMSes it to them.
To test mid-program locally, move the program start date back (e.g. set `Program.startDate` to today minus 8 days) so "today" is Day 9.

## Kiosk
`/kiosk` (tablet, landscape): start, mobile + daily code, choose child, photo with 3 s countdown, pickup person, done / already-in / not-checked-in screens. Resets after 60 s idle; done screens return after 8 s.
Pairing: open `/kiosk/pair` once per tablet and enter `KIOSK_PAIR_CODE` (cookie `ls_kiosk`, revoke by deleting the KioskDevice row). The parent signs in with a fresh code each time; the kiosk holds only a 10-minute token in memory.
APIs: `POST /api/kiosk/pair`, `POST /api/kiosk/otp/{request,verify}`, `GET /api/kiosk/session`, `POST /api/kiosk/{check-in,check-out}`.

## Admin
`/admin` (laptop): sign in with email + password (bcrypt, 12 h session cookie `ls_admin`, rate limited). Create the first admin with `ADMIN_EMAIL` / `ADMIN_PASSWORD` in `.env` then `npx prisma db seed`.
Pages: Dashboard, Program (dates, hours, announcements, kiosk tablets), Children (search, CSV), Attendance (per day, correct status with a required reason), Audit log and CSV reports. Every change and export is written to `AuditLog`.

## Production checklist
- Set `SESSION_SECRET` (32+ random chars), `DATABASE_URL`, `APP_URL` (https), a real `SMS_PROVIDER`, and `KIOSK_PAIR_CODE` (12+ chars, or leave empty to disable pairing). In production the server refuses to start if any are unsafe (`instrumentation.ts`).
- Serve only over HTTPS (HSTS is sent in production). Run `npx prisma migrate deploy` on each release.
- Cross-site POSTs to `/api` are rejected (`proxy.ts`); pages and APIs send `Cache-Control: no-store`.
- Backups: `scripts/backup.sh` nightly (pg_dump, 14 days kept); copy them off the server and test a restore.
- Housekeeping: run `npx tsx scripts/purge.ts` daily to drop expired codes and old rate-limit rows.
- Monitoring: `GET /api/health` returns 200 only when the database answers.
- Known: `npm audit` reports issues in the Prisma CLI's own tooling (build/deploy time only, not in the running site).

## Deploying
See `deploy/README.md` (pm2 + nginx + PostgreSQL on Ubuntu, with scripts and config files).
