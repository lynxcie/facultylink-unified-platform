# FacultyLink — Integrated Faculty-Based Learning & Training Management System

A full-stack **Next.js 16 (App Router)**, **TypeScript**, **Tailwind CSS v4**, and **MySQL** web platform for academic consultation scheduling, faculty mentorship, student-faculty messaging, learning resources, post-consultation assessments, and administrative oversight.

---

## Features Implemented

- **Three Dedicated Role Portals:** **Student** (institutional email / ID + 6-digit email verification), **Faculty** (registration + email verification + Admin directory approval), and **System Administrator** (protected admin account with full user, directory, and analytics oversight).
- **Live Public Faculty Directory & Profiles:** Real-time searchable and filterable directory powered directly by MySQL/TiDB Cloud — displays live open slot counts, next available consultation date/time, completed consultation totals, and average student ratings with zero hardcoded data.
- **Consultation Scheduling & Conflict Protection:** Faculty create and manage date/time consultation slots (anchored to `Asia/Manila` UTC+8 across local and Vercel UTC servers); students book open slots with automatic duplicate-booking blocking (`409`), cross-faculty schedule conflict detection, slot-deletion locks for active requests, and automatic slot release on cancellation or decline.
- **Flexible Request Workflow & Alternative Time Proposals:** Full request lifecycle (`Pending`, `Approved`, `Alternative Time Proposed`, `Completed`, `Declined`, `Cancelled`) — faculty can propose conflict-checked alternative times, students can accept or decline proposals (with expired-proposal guards), and past approved consultations are protected from accidental cancellation.
- **Request-Linked Real-Time Student–Faculty Messaging:** Dedicated consultation chat threads scoped strictly to the participating student and faculty member, with live unread counters, per-message read tracking, and inline delivery error recovery.
- **Learning Hub, Post-Consultation Assessments & Feedback:** Faculty publish study guides, reference links, and multiple-choice assessments scoped to their subjects; students access materials, take post-consultation quizzes (guarded by completed consultations with one attempt per assessment), and submit 1–5 star session feedback that feeds directly into faculty ratings and admin reports.
- **Admin Governance & Printable Analytics Reports:** Real-time system overview, user activation/deactivation (with Admin self-lockout protection), faculty approval & public visibility controls, and live printable reports across consultations, subjects, and satisfaction ratings.
- **Security, Notifications & Forgot Password Flow:** Salted `PBKDF2-SHA256` password hashing, 6-digit email verification codes via Brevo SMTP / Resend, 15-minute expiring Forgot Password email reset codes persisted in MySQL, and per-user persisted in-app notification bell with read/unread tracking.

---

## Tech Stack

- **Frontend & API Runtime:** Next.js `16.4.6` (App Router, React `19.3`)
- **Language:** TypeScript `5`
- **Styling:** Tailwind CSS `v4`
- **Database:** MySQL (`mysql2/promise`) — works seamlessly with **local XAMPP MySQL** and **TiDB Cloud Serverless** (TLS/SSL auto-enabled for remote hosts)
- **Authentication & Security:** Salted `PBKDF2-SHA256` password hashing (`lib/cryptoSecurity.ts`), 6-digit email verification codes, and 15-minute expiring Forgot Password security codes stored in MySQL
- **Email Delivery:** Nodemailer (Brevo SMTP relay) with Brevo HTTP API and Resend fallbacks

---

## Prerequisites

- **Node.js** `20+` and **npm**
- **MySQL** `8.0+` (local **XAMPP MySQL** on `127.0.0.1:3306` or a managed cloud database such as **TiDB Cloud Serverless**)
- *(Optional)* A **Brevo** or **Resend** account for live outbound verification and password-reset emails

---

## Setup Steps

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment Variables

Copy the template file to `.env.local` and fill in your real database and email credentials before starting the application:

```bash
# macOS / Linux
cp .env.example .env.local

# Windows PowerShell
Copy-Item .env.example .env.local
```

> **Important:** Never commit `.env.local` or `.env` files to GitHub. `.env.local` is already excluded in `.gitignore`.

### 3. Start MySQL & Run the Application

Make sure your MySQL server (e.g., XAMPP MySQL) is running, then launch the development server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser. All database tables are **automatically created** on the first API request via `lib/db.ts`.

### 4. Production Build & Start

```bash
# Verify lint rules
npm run lint

# Create an optimized production build
npm run build

# Start the production server
npm run start
```

---

## Environment Variables

Configure these in `.env.local` for local development or in **Vercel → Project Settings → Environment Variables** for production:

| Variable | Scope | Required | Default | Description |
| :--- | :--- | :--- | :--- | :--- |
| `DB_HOST` | Server | Yes | `127.0.0.1` | MySQL hostname (`127.0.0.1` for local XAMPP or cloud endpoint such as TiDB Cloud) |
| `DB_PORT` | Server | No | `3306` | MySQL port (`3306` for XAMPP, `4000` for TiDB Cloud) |
| `DB_USER` | Server | Yes | `root` | MySQL database username |
| `DB_PASSWORD` | Server | No | *(empty)* | MySQL password (blank for default XAMPP; required for cloud MySQL) |
| `DB_NAME` | Server | Yes | `facultylink` | Target MySQL database name (auto-created locally if missing) |
| `ADMIN_EMAIL` | Server | Optional | `admin@facultylink.local` | Email for initial System Administrator bootstrap (only used when `ADMIN_PASSWORD` is set) |
| `ADMIN_PASSWORD` | Server | Optional | *(none)* | Initial password for System Administrator bootstrap (hashed with PBKDF2-SHA256; never hardcoded) |
| `ADMIN_NAME` | Server | Optional | `System Administrator` | Display name for initial System Administrator bootstrap |
| `SMTP_HOST` | Server | Optional | *(none)* | SMTP relay host (e.g. `smtp-relay.brevo.com`) for live email delivery |
| `SMTP_PORT` | Server | Optional | `587` | SMTP port (`587` STARTTLS) |
| `SMTP_USER` | Server | Optional | *(none)* | SMTP login username |
| `SMTP_PASS` | Server | Optional | *(none)* | SMTP relay key / password |
| `SMTP_FROM_EMAIL` | Server | Optional | *(none)* | Verified sender email address used for verification & reset emails |
| `SMTP_FROM_NAME` | Server | Optional | `FacultyLink` | Display name shown in outbound emails |
| `BREVO_API_KEY` | Server | Optional | *(none)* | Brevo HTTP API key (fallback if SMTP is not set) |
| `BREVO_SENDER_EMAIL` | Server | Optional | *(none)* | Verified sender email for Brevo HTTP API |
| `BREVO_SENDER_NAME` | Server | Optional | `FacultyLink Academic Portal` | Sender display name for Brevo HTTP API |
| `RESEND_API_KEY` | Server | Optional | *(none)* | Resend API key (secondary email fallback) |
| `RESEND_FROM` | Server | Optional | `FacultyLink <onboarding@resend.dev>` | Verified sender address for Resend |
| `NEXT_PUBLIC_APP_URL` | Public | Optional | *(auto-detected)* | Canonical site URL used in outbound email links (e.g. `https://facultylink-unified-platform.vercel.app`) |

> **Note on TLS/SSL:** When `DB_HOST` is not `localhost` or `127.0.0.1`, `lib/db.ts` automatically enables TLS 1.2+ encryption so cloud MySQL providers like TiDB Cloud connect securely without extra flags.

---

## Initial System Admin & First-Run Setup

1. Ensure `DB_HOST`, `DB_USER`, `DB_PASSWORD`, and `DB_NAME` are set in `.env.local` and MySQL is running.
2. Start the app (`npm run dev`) and visit `/facultylink/login`.
3. On first database initialization, `lib/db.ts` automatically creates all required tables and seeds the initial **System Administrator** account if no admin exists yet.
4. Follow the initial workflow:
   - **Register Accounts (`/facultylink/register`):** Students and faculty sign up with their email & ID number and verify via a 6-digit email code.
   - **Approve Faculty Profiles (`/facultylink/admin/faculty-directory`):** Administrators approve and publish registered faculty so they appear in the live public Faculty Directory and Student Find Faculty pages.
   - **Post Consultation Slots (`/facultylink/faculty-portal/consultations`):** Faculty create date/time consultation slots (anchored to `Asia/Manila` UTC+8 so local and Vercel UTC servers always stay synchronized).
   - **Book & Manage Consultations (`/facultylink/student/find-faculty`):** Students book open slots, receive real-time conflict/duplicate protection, message faculty, complete post-consultation assessments, and submit feedback.
   - **Forgot Password (`/facultylink/login`):** Any user who forgets or mistypes their password can request a 6-digit security code sent to their registered email (valid for 15 minutes) to reset their password securely.

---

## Database Schema Overview

All 10 MySQL tables are auto-initialized on startup in `lib/db.ts`:

| Table | Purpose |
| :--- | :--- |
| `users` | Student, faculty, and admin accounts, PBKDF2 password hashes & salts, approval/visibility flags, and faculty profile metadata |
| `faculty_slots` | Faculty consultation availability slots (`slot_date`, `start_time`, `end_time`, `location`, live booking status) |
| `consultation_requests` | Student consultation requests (`Pending`, `Approved`, `Alternative Time Proposed`, `Completed`, `Declined`, `Cancelled`) and post-session student feedback |
| `consultation_messages` | Request-linked student-faculty chat messages with per-message read status |
| `learning_resources` | Faculty-published study guides, reference links, and documents |
| `learning_assessments` | Post-consultation multiple-choice quizzes created by faculty |
| `assessment_attempts` | Student quiz submissions and scores (one attempt per student per assessment) |
| `notification_reads` | Per-user persisted notification read states |
| `password_reset_codes` | One-time 6-digit password reset codes (15-minute expiry, 5-attempt lockout) |
| `email_verification_codes` | Server-verified 6-digit email verification codes (15-minute expiry, 5-attempt lockout) |

---

## Project Structure

```text
├── app/
│   ├── page.tsx                  # Mother Dashboard (platform gateway)
│   ├── trainme/                  # TrainME 2.0 training module entry
│   ├── facultylink/
│   │   ├── page.tsx              # FacultyLink public landing page
│   │   ├── faculty/              # Live public Faculty Directory & [id] profiles
│   │   ├── login/ & register/    # Sign In (with Forgot Password) & Registration
│   │   ├── student/              # Student Portal (dashboard, find-faculty, requests, messages, learning-hub)
│   │   ├── faculty-portal/       # Faculty Portal (dashboard, consultations, learning-hub, messages, profile)
│   │   └── admin/                # Admin Portal (overview, users, faculty-directory, reports)
│   └── api/                      # Next.js Route Handlers (auth, users, consultations, learning, notifications)
├── components/                   # Shared UI shells, cards, headers, footers, and notification bell
├── lib/                          # Database pool & schema init, crypto hashing, timezone booking utilities
└── public/                       # Static assets and images
```

---

## Deployment (Vercel + TiDB Cloud)

1. Push the repository to GitHub (excluding `.env.local`, `node_modules`, and `.next`).
2. Import the repository in **Vercel** and add the MySQL (`DB_*`) and SMTP (`SMTP_*`) variables under **Settings → Environment Variables**.
3. Deploy — Vercel automatically builds the Next.js App Router project and connects over TLS to TiDB Cloud.
