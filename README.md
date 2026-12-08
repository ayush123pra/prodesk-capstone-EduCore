# 🎓 EduCore — Enterprise Learning Management System (LMS)

**Status:** Deployed to Production (Capstone Complete)  
**Track:** Frontend Specialist (Track A) — Prodesk IT Internship  
**Live Application:** [https://prodesk-capstone-educore-teal.vercel.app](https://prodesk-capstone-educore-teal.vercel.app)  
**GitHub Repository:** [ayush123pra/prodesk-capstone-EduCore](https://github.com/ayush123pra/prodesk-capstone-EduCore)

---

## 1. Overview

**EduCore** is a full-stack Learning Management System engineered with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, **Recharts**, and **Supabase**. Built across structured capstone sprints, it combines SSR-protected authentication, full course and enrollment CRUD operations, PostgreSQL schema hardening with 13 Row Level Security (RLS) policies, and real-time learning analytics in a production Vercel deployment.

---

## 2. Core Features

* **Authentication & SSR Route Protection:**
  * Email/password user registration (`/register`) and sign-in (`/login`) powered by Supabase Auth (`@supabase/ssr`).
  * Root-level `middleware.ts` refreshes auth sessions automatically and restricts unauthenticated access to `/dashboard`.
* **Complete Course & Enrollment CRUD:**
  * **Create:** Add new courses with title, category, description, and metadata via `CreateCourseForm`.
  * **Read:** Query user-scoped courses, enrollment statuses, and learner progress directly from Supabase PostgreSQL through `src/services/courses.ts`.
  * **Update:** Edit course details (`EditCourseModal`) and update enrollment status or completion percentage (`EditEnrollmentModal`), backed by database-level `updated_at` triggers.
  * **Delete:** Safely remove courses using a confirmation modal (`DeleteConfirmModal`) with clean relational handling.
* **Interactive Analytics & KPI Dashboard:**
  * Real-time KPI summary cards and responsive **Recharts** visualizations (`CourseCharts.tsx`) powered by aggregation utilities (`src/lib/analytics.ts`) to track course distribution, enrollment status, and completion progress.
* **Database Hardening & Row Level Security (RLS):**
  * Enforced via `supabase/migrations/schema_hardening.sql` with 13 PostgreSQL RLS policies, relational constraints, and automated timestamp triggers so users can only view and mutate authorized records.

---

## 3. Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Framework** | Next.js (App Router, Turbopack) |
| **Language** | TypeScript |
| **Styling** | Tailwind CSS |
| **Data Visualization** | Recharts |
| **Backend & Auth** | Supabase (PostgreSQL, Supabase Auth, `@supabase/ssr`) |
| **Deployment & Hosting** | Vercel |

---

## 4. Database & Security Architecture

* **Tables & Typing:** Strongly typed database models in `src/types/database.ts` covering courses, user enrollments, status states, and completion metrics.
* **Schema Hardening (`supabase/migrations/schema_hardening.sql`):**
  * Enforces foreign-key relationships, check constraints, and automatic `updated_at` column updates on row modification.
  * Applies **13 Row Level Security (RLS) policies** across application tables to isolate user data and enforce authenticated `SELECT`, `INSERT`, `UPDATE`, and `DELETE` permissions at the PostgreSQL layer.

---

## 5. Project Structure

```text
prodesk-capstone-EduCore/
├── src/
│   ├── app/
│   │   ├── (auth)/
│   │   │   ├── login/page.tsx              # Authenticated sign-in page
│   │   │   └── register/page.tsx           # New user registration page
│   │   ├── (dashboard)/
│   │   │   └── dashboard/page.tsx          # Protected LMS dashboard, CRUD & analytics
│   │   ├── layout.tsx                      # Root application layout & global styles
│   │   └── page.tsx                        # Public landing page
│   ├── components/
│   │   └── dashboard/
│   │       ├── CourseCharts.tsx            # Recharts analytics visualizations
│   │       ├── CreateCourseForm.tsx        # Create course form component
│   │       ├── DeleteConfirmModal.tsx      # Course deletion confirmation modal
│   │       ├── EditCourseModal.tsx         # Course update modal
│   │       └── EditEnrollmentModal.tsx     # Enrollment & progress update modal
│   ├── lib/
│   │   └── analytics.ts                    # KPI & chart data aggregation helpers
│   ├── services/
│   │   └── courses.ts                      # Supabase PostgreSQL CRUD service layer
│   └── types/
│       └── database.ts                     # TypeScript database schema interfaces
├── supabase/
│   └── migrations/
│       └── schema_hardening.sql            # Triggers, constraints & 13 RLS policies
├── middleware.ts                           # Supabase SSR session refresh & route guard
├── .env.example                            # Required environment variable template
├── Prompts.md                              # AI-assisted engineering & prompt log
└── README.md                               # Capstone documentation
```

---

## 6. Local Setup & Installation

### 1. Clone the Repository
```bash
git clone [https://github.com/ayush123pra/prodesk-capstone-EduCore.git](https://github.com/ayush123pra/prodesk-capstone-EduCore.git)
cd prodesk-capstone-EduCore
```

### 2. Install Dependencies
```bash
npm install
```

### 3. Configure Environment Variables
Create a `.env.local` file in the project root using `.env.example` as a template:
```bash
cp .env.example .env.local
```

Add your Supabase project credentials to `.env.local`:
```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
```

### 4. Apply Database Migrations
Open your Supabase **SQL Editor** and execute `supabase/migrations/schema_hardening.sql` to configure the database constraints, `updated_at` triggers, and 13 RLS policies.

### 5. Start the Development Server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## 7. Production Deployment (Vercel & Supabase)

1. **Vercel Environment Variables:** Configure `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` in **Project Settings → Environment Variables** for the Production environment.
2. **Supabase Auth Redirect Configuration:** In Supabase Dashboard under **Authentication → URL Configuration**, add `https://prodesk-capstone-educore-teal.vercel.app/**` to **Redirect URLs** so sign-in and registration callbacks resolve on the production domain.

---

## 8. Verification & Quality Checks

* **Static Type Verification:** `npx tsc --noEmit`
* **Linting:** `npm run lint`
* **Production Build Verification:** `npm run build`
* **End-to-End Production Smoke Tests:** Verified live authentication redirects, `/dashboard` data loading, Recharts rendering, and persistent Create/Update/Delete course operations across hard refreshes on [prodesk-capstone-educore-teal.vercel.app](https://prodesk-capstone-educore-teal.vercel.app).

---

## 9. Author

**Ayush**  
Frontend Specialist Intern (Track A) — Prodesk IT  
GitHub: [@ayush123pra](https://github.com/ayush123pra)
