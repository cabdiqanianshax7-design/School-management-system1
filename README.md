# Ilays Academy — School Management System

A full-stack, role-based school management web app built with **Next.js 15 (App Router)**, **TypeScript**, **Tailwind CSS**, **Prisma**, and **SQLite**.

## Modules

| Module | What it does |
| --- | --- |
| **Dashboard** | Key metrics, 7-day attendance trend, fee collection breakdown, class enrollment, recent activity |
| **Students** | Search/filter, admissions, edit, delete, and full student profile (attendance, results, invoices) |
| **Teachers** | Staff directory, employee codes, specializations, class assignments, status |
| **Classes & Subjects** | Class/section setup, class teachers, enrollment capacity, subject mapping |
| **Attendance** | Mark by class & date (Present / Absent / Late / Excused), bulk "All Present", history with filters |
| **Exams & Results** | Exam setup, subject-wise marks entry with auto grades, ranked results summary, printable report cards |
| **Fees & Payments** | Fee plans, individual & bulk invoice generation, payment recording with automatic balance/status recalculation, payment history |
| **Reports** | Printable student directory, attendance summary, exam results, fee collection, and staff directory with live filters |
| **Report Cards** | Per-student printable report card with subject-wise marks, grades, attendance, fee status, and signature lines (from student profile) |
| **Settings** | School profile, academic year & term, user/role management, activity audit log |

## Roles & permissions

| Role | Access |
| --- | --- |
| **Admin** | Full access to all modules, user management, settings, destructive actions |
| **Teacher** | View core modules; mark attendance; create exams and enter marks |
| **Accountant** | View core modules; manage fee plans, invoices, and payments |

Authentication uses a signed, HTTP-only session cookie (`HMAC-SHA256`) and `scrypt` password hashing. All API routes enforce authentication and role checks server-side.

## Getting started

```bash
npm install
npm run db:push       # create SQLite database from Prisma schema
npm run db:seed       # populate demo data (36 students, 8 teachers, 6 classes, exams, invoices)
npm run dev           # http://localhost:3000
```

For a production build:

```bash
npm run build
npm start
```

Set `COOKIE_SECURE="true"` in `.env` when serving over HTTPS in production, and replace `SESSION_SECRET` with a strong random value.

### Demo accounts

| Role | Email | Password |
| --- | --- | --- |
| Administrator | `admin@school.edu` | `Admin@123` |
| Teacher | `teacher@school.edu` | `Teacher@123` |
| Accountant | `accountant@school.edu` | `Accountant@123` |
| Student | `student@school.edu` | `Student@123` |

Every student has a portal account linked to their `Student` record (default password `Student@123`). They can sign in with their **full name**, **student email**, or **admission number** (e.g. `ADM-2601`). After signing in, students land on **My Results** and can view/print **only their own exam results** — all other pages and API endpoints return a redirect or `403`.

## Useful commands

- `npm run db:reset` — recreate database and re-seed demo data
- `npm run db:studio` — open Prisma Studio to inspect the database
- `npm run build` — run Prisma client generation, type-check, and production build

## Project structure

```
prisma/
  schema.prisma           # 14 models, SQLite datasource
  seed.ts                 # realistic demo dataset
src/
  app/
    (app)/                # authenticated pages (shell, dashboard, modules)
    login/                # login screen
    api/                  # REST route handlers with Zod validation + role guards
  components/
    ui.tsx                # server/client-safe presentational primitives
    ui-client.tsx         # ToastProvider, Modal, ConfirmDialog
    shell.tsx             # responsive sidebar + top bar
    pages/                # interactive client views for each module
  lib/
    prisma.ts             # Prisma singleton
    auth.ts               # password hashing, signed sessions, page guards
    api.ts                # withAuth wrapper, activity logging, invoice recalc
    utils.ts              # formatting, grades, status tones
```
