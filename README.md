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
